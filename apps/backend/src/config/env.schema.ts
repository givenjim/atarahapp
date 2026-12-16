import { z } from 'zod';

const csv = z
  .string()
  .default('')
  .transform((v) =>
    v
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );

/** An empty value in a .env file means "not set". */
const optionalUrl = z.preprocess((v) => (v === '' ? undefined : v), z.string().url().optional());

/**
 * Environment contract. The app refuses to start if any required value is missing or invalid
 * (Master Prompt P0-M3). Names carry the ATARAH_ prefix.
 */
export const envSchema = z
  .object({
    ATARAH_ENV: z.enum(['dev', 'test', 'staging', 'production']).default('dev'),
    ATARAH_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    /**
     * How many reverse proxies sit in front of the API (Express "trust proxy" hop count). 0 means none: `req.ip` is the
     * socket address. Behind a load balancer set 1, otherwise every client shares the balancer's address, which merges
     * all rate-limit buckets and defeats the M-Pesa callback IP allow-list (P2-M8).
     */
    ATARAH_TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
    ATARAH_PUBLIC_URL: z.string().url(),
    /**
     * Keep a free hosted plan awake: every N minutes the API requests its own public `/health/live`, which counts as
     * outside traffic for the host's idle timer (Render free sleeps after about 15 minutes). 0 turns it off. Use 10
     * on the free hosted dev API; leave 0 locally and in tests.
     */
    ATARAH_KEEP_ALIVE_MINUTES: z.coerce.number().int().min(0).max(14).default(0),
    ATARAH_CORS_ORIGINS: csv,

    /** Supabase transaction pooler (port 6543 in the cloud), connecting as the `atarah_backend` role. */
    ATARAH_DATABASE_URL: z.string().url(),
    /** Direct connection for Prisma migrations and long-running jobs. Not needed at runtime. */
    ATARAH_DIRECT_URL: optionalUrl,
    ATARAH_REDIS_URL: z.string().url(),

    /** Supabase project API URL as the backend reaches it, e.g. http://127.0.0.1:55321 locally. */
    ATARAH_SUPABASE_URL: z.string().url(),
    /** What clients see in signed storage URLs, when it differs from the backend's view (emulator: 10.0.2.2). */
    ATARAH_SUPABASE_PUBLIC_URL: optionalUrl,
    /**
     * Publishable (anon) key. Optional: only needed to check a member's current password and to run the email and phone
     * change flows on their behalf (both are Supabase Auth calls made with the member's own session). Public by design.
     */
    ATARAH_SUPABASE_PUBLISHABLE_KEY: z.string().optional().default(''),
    /** Service-role (secret) key. Backend secret store only: never a client, the repo or logs. */
    ATARAH_SUPABASE_SECRET_KEY: z.string().min(20),
    /** Legacy HS256 JWT secret, only for projects without asymmetric signing keys. JWKS is preferred. */
    ATARAH_SUPABASE_JWT_SECRET: z.string().optional().default(''),
    /** `v1,whsec_<base64>` secret that signs the Send SMS auth hook (Standard Webhooks). */
    ATARAH_SEND_SMS_HOOK_SECRET: z.string().min(32, 'must be at least 32 characters'),

    ATARAH_STORAGE_BUCKET_PUBLIC: z.string().min(1).default('public-media'),
    ATARAH_STORAGE_BUCKET_PRIVATE: z.string().min(1).default('private-media'),
    ATARAH_STORAGE_BUCKET_EVIDENCE: z.string().min(1).default('verification-evidence'),

    ATARAH_SMTP_HOST: z.string().min(1).default('localhost'),
    ATARAH_SMTP_PORT: z.coerce.number().int().default(55325),
    ATARAH_EMAIL_FROM: z.string().min(3).default('Atarah <no-reply@atarah.app>'),
    ATARAH_SMS_PROVIDER: z.enum(['log', 'africastalking']).default('log'),
    /** Africa's Talking SMS (DEC-279). Required when ATARAH_SMS_PROVIDER=africastalking. */
    AT_USERNAME: z.string().optional().default(''),
    AT_API_KEY: z.string().optional().default(''),
    AT_SENDER_ID: z.string().optional().default(''),

    /** Origin used to build links in emails (the app's universal-link domain). Assumed until DEC-007 is confirmed. */
    ATARAH_APP_LINK_BASE_URL: z.string().url().default('https://atarah.app'),
    /** Chromium-family browser used to print CVs to PDF (P2-M7). Empty means auto-detect common install paths. */
    ATARAH_PDF_BROWSER_PATH: z.string().optional().default(''),
    ATARAH_FCM_SERVICE_ACCOUNT_JSON: z.string().optional().default(''),
    /** Bearer token the monitoring system presents to GET /metrics. Required in staging and production. */
    ATARAH_METRICS_TOKEN: z.string().optional().default(''),
    ATARAH_SENTRY_DSN: z.string().optional().default(''),

    /**
     * Payments (P2-M1). All optional: without them M-Pesa reports itself unavailable instead of failing the boot.
     * `sandbox` talks to Safaricom's sandbox; `production` is refused outside the production environment.
     */
    ATARAH_MPESA_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
    ATARAH_MPESA_CONSUMER_KEY: z.string().optional().default(''),
    ATARAH_MPESA_CONSUMER_SECRET: z.string().optional().default(''),
    ATARAH_MPESA_SHORTCODE: z.string().optional().default(''),
    ATARAH_MPESA_PASSKEY: z.string().optional().default(''),
    /** The unguessable path segment of the callback URL (at least 32 characters). */
    ATARAH_MPESA_CALLBACK_TOKEN: z.string().optional().default(''),
    /** Public origin Safaricom calls back (an https tunnel in development). Defaults to ATARAH_PUBLIC_URL. */
    ATARAH_MPESA_CALLBACK_BASE_URL: optionalUrl,
    /** Optional allow-list of Safaricom source IPs. Empty means "token only". */
    ATARAH_MPESA_CALLBACK_IPS: csv,
    /** Base64 of 32 random bytes: encrypts raw provider payloads at rest. Dev and test derive a stand-in. */
    ATARAH_PAYMENTS_ENCRYPTION_KEY: z.string().optional().default(''),

    /**
     * AI foundation (P3-M1). The key comes from the secret store only. Without a key, dev and test use the
     * deterministic fake provider; staging and production report AI as unavailable (never the fake).
     * ATARAH_AI_PROVIDER: auto = anthropic when a key exists, otherwise fake outside production.
     */
    ATARAH_AI_PROVIDER: z.enum(['auto', 'anthropic', 'fake']).default('auto'),
    ATARAH_AI_API_KEY: z.string().optional().default(''),
    ATARAH_AI_MODEL: z.string().min(1).default('claude-sonnet-5-5'),
    ATARAH_AI_BASE_URL: optionalUrl,
    ATARAH_AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(30000),

    /** Tooling only: skip opening DB/Redis connections (OpenAPI export). Never set in deployed environments. */
    ATARAH_SKIP_CONNECT: z
      .enum(['0', '1'])
      .default('0')
      .transform((v) => v === '1'),
  })
  .superRefine((env, ctx) => {
    if (env.ATARAH_MPESA_ENV === 'production' && env.ATARAH_ENV !== 'production') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ATARAH_MPESA_ENV'],
        message: 'live M-Pesa is only allowed when ATARAH_ENV is production',
      });
    }
    if (env.ATARAH_MPESA_CALLBACK_TOKEN && env.ATARAH_MPESA_CALLBACK_TOKEN.length < 32) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ATARAH_MPESA_CALLBACK_TOKEN'],
        message: 'must be at least 32 characters (it is the unguessable part of the callback URL)',
      });
    }
    if (
      env.ATARAH_PAYMENTS_ENCRYPTION_KEY &&
      Buffer.from(env.ATARAH_PAYMENTS_ENCRYPTION_KEY, 'base64').length !== 32
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ATARAH_PAYMENTS_ENCRYPTION_KEY'],
        message: 'must be base64 of exactly 32 bytes',
      });
    }
    if (env.ATARAH_ENV === 'production' || env.ATARAH_ENV === 'staging') {
      for (const key of ['ATARAH_SEND_SMS_HOOK_SECRET'] as const) {
        if (env[key].startsWith('change-me')) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [key],
            message: 'placeholder secret is not allowed outside dev/test',
          });
        }
      }
      if (env.ATARAH_SMS_PROVIDER === 'log') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['ATARAH_SMS_PROVIDER'],
          message: 'the log sink is a development stand-in; configure a real SMS provider',
        });
      }
      if (env.ATARAH_SMS_PROVIDER === 'africastalking') {
        for (const key of ['AT_USERNAME', 'AT_API_KEY'] as const) {
          if (!env[key]) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: [key],
              message: 'required when ATARAH_SMS_PROVIDER=africastalking',
            });
          }
        }
        if (env.AT_USERNAME === 'sandbox') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['AT_USERNAME'],
            message: "the Africa's Talking sandbox account is not allowed in staging or production",
          });
        }
      }
      if (env.ATARAH_METRICS_TOKEN.length < 24) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['ATARAH_METRICS_TOKEN'],
          message: 'required (at least 24 characters) in staging and production',
        });
      }
      if (env.ATARAH_SKIP_CONNECT) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['ATARAH_SKIP_CONNECT'],
          message: 'must not be set outside dev/test',
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

/** Parse and validate. Throws one readable error listing every problem. */
export function parseEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const lines = result.error.issues.map(
      (i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`,
    );
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  return result.data;
}
