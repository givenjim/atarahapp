import { type NestExpressApplication } from '@nestjs/platform-express';
import { type INestApplication, RequestMethod } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import { compressionMiddleware } from './common/compression.middleware';
import { AllExceptionsFilter } from './common/http-exception.filter';
import { noStoreMiddleware } from './common/no-store.middleware';
import { requestIdMiddleware } from './common/request-id.middleware';
import { ResponseEnvelopeInterceptor } from './common/response-envelope.interceptor';
import { documentErrors } from './common/openapi-errors';
import { createValidationPipe } from './common/validation.pipe';
import { AppConfigService } from './config/app-config.service';

export const API_PREFIX = 'api/v1';
/** Largest JSON body the API reads: the CSV import (1 MB of text) plus the envelope around it. */
export const JSON_BODY_LIMIT = '1200kb';

/** Applied identically by main.ts and by integration tests so tests exercise the real pipeline. */
export function configureApp(app: INestApplication, options: { useLogger?: boolean } = {}): void {
  const config = app.get(AppConfigService);

  if (options.useLogger !== false) app.useLogger(app.get(Logger));

  // Explicit payload limits (Express would apply 100 KB silently, which is too small for a 1 MB CSV import and was never
  // a stated choice). Strings are also length-limited by their DTOs; uploads go to Storage, not through the API.
  // `req.ip` feeds the rate limiter, the audit log and the M-Pesa callback allow-list, so it has to be the client, not the
  // load balancer in front of us (P2-M8). Off by default; set ATARAH_TRUST_PROXY to the number of proxies in front.
  if (config.trustProxyHops > 0) {
    (app as NestExpressApplication).set('trust proxy', config.trustProxyHops);
  }
  (app as NestExpressApplication).useBodyParser('json', { limit: JSON_BODY_LIMIT });
  (app as NestExpressApplication).useBodyParser('urlencoded', { extended: true, limit: '100kb' });
  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(noStoreMiddleware); // F-08
  // gzip / brotli for JSON bodies of 1 KB or more (P3-M5).
  app.use(compressionMiddleware);
  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Idempotency-Key',
      'X-Request-Id',
      'X-CSRF-Token',
    ],
    exposedHeaders: ['X-Request-Id', 'Retry-After'],
    maxAge: 600,
  });

  // Health probes live outside the versioned prefix.
  // The public CV / EPK page (P2-M7) lives at the share URL's own path, `/{handle}/cv/{token}`.
  app.setGlobalPrefix(API_PREFIX, {
    exclude: [
      'health/live',
      'health/ready',
      'metrics',
      { path: ':handle/cv/:token', method: RequestMethod.GET },
    ],
  });
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
  app.enableShutdownHooks();
}

export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const builder = new DocumentBuilder()
    .setTitle('Atarah API')
    .setDescription('Atarah — Create · Connect · Grow. Versioned REST API (Luxaion Creatives).')
    .setVersion('1.0')
    .addServer('/')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'access-token')
    .build();
  // Operation ids are the plain method names so generated clients read login(), not authControllerLogin().
  return documentErrors(
    SwaggerModule.createDocument(app, builder, {
      operationIdFactory: (_controllerKey: string, methodKey: string) => methodKey,
    }),
  );
}

/** Swagger UI at /api/docs, in non-production environments only. */
export function setupSwagger(app: INestApplication): void {
  const config = app.get(AppConfigService);
  if (config.isProduction) return;
  SwaggerModule.setup('api/docs', app, buildOpenApiDocument(app), {
    jsonDocumentUrl: 'api/docs/openapi.json',
  });
}
