import { type NextFunction, type Request, type Response } from 'express';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

/** Responses smaller than this are sent as they are: the headers cost more than the saving. */
export const COMPRESSION_THRESHOLD_BYTES = 1024;

const COMPRESSIBLE = /json|text\/|javascript|xml|svg/i;

/** Which encoding the client accepts (brotli preferred), or null. */
export function chooseEncoding(acceptEncoding: string | undefined): 'br' | 'gzip' | null {
  if (!acceptEncoding) return null;
  const accepted = new Map<string, number>();
  for (const part of acceptEncoding.split(',')) {
    const [name, ...params] = part.trim().toLowerCase().split(';');
    const q = params.map((p) => /q=([\d.]+)/.exec(p)?.[1]).find(Boolean);
    accepted.set(name!.trim(), q === undefined ? 1 : Number(q));
  }
  const ok = (n: string) => (accepted.get(n) ?? accepted.get('*') ?? 0) > 0;
  if (ok('br')) return 'br';
  if (ok('gzip')) return 'gzip';
  return null;
}

/**
 * Response compression for the JSON API (P3-M5), without a third-party dependency. It buffers a response only when
 * the body is written in one go (which is how Nest sends JSON) and compresses it when it is text, not already encoded
 * and at least 1 KB. Streamed responses (anything that calls `write` before `end`) pass through untouched.
 */
export function compressionMiddleware(req: Request, res: Response, next: NextFunction): void {
  const encoding = chooseEncoding(req.headers['accept-encoding'] as string | undefined);
  if (!encoding || req.method === 'HEAD') return next();

  const originalEnd = res.end.bind(res) as (...a: unknown[]) => Response;
  const originalWrite = res.write.bind(res) as (...a: unknown[]) => boolean;
  let streamed = false;

  res.write = ((...args: unknown[]) => {
    streamed = true;
    return originalWrite(...args);
  }) as typeof res.write;

  res.end = ((chunk?: unknown, ...rest: unknown[]) => {
    if (!res.headersSent) res.vary('Accept-Encoding');
    const type = String(res.getHeader('Content-Type') ?? '');
    const cacheControl = String(res.getHeader('Cache-Control') ?? '');
    const eligible =
      !streamed &&
      chunk !== undefined &&
      chunk !== null &&
      typeof chunk !== 'function' &&
      !res.headersSent &&
      !res.getHeader('Content-Encoding') &&
      res.statusCode !== 204 &&
      res.statusCode !== 304 &&
      COMPRESSIBLE.test(type) &&
      !/no-transform/i.test(cacheControl);
    if (!eligible) return originalEnd(chunk, ...rest);

    const body = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8');
    if (body.length < COMPRESSION_THRESHOLD_BYTES) return originalEnd(chunk, ...rest);

    const out =
      encoding === 'br'
        ? brotliCompressSync(body, {
            params: { [constants.BROTLI_PARAM_QUALITY]: 4, [constants.BROTLI_PARAM_SIZE_HINT]: body.length },
          })
        : gzipSync(body, { level: 6 });
    res.setHeader('Content-Encoding', encoding);
    res.setHeader('Content-Length', out.length);
    // A weak validator is the most we can promise after re-encoding.
    const etag = res.getHeader('ETag');
    if (typeof etag === 'string' && !etag.startsWith('W/')) res.setHeader('ETag', `W/${etag}`);
    return originalEnd(out);
  }) as typeof res.end;

  next();
}
