import { type AppConfigService } from '../config/app-config.service';
import { parseEnv } from '../config/env.schema';
import { BreakerRegistry, CircuitOpenError } from '../resilience/circuit-breaker';
import { guardSms } from '../resilience/guarded-providers';
import { AfricasTalkingSmsProvider } from './africastalking-sms.provider';

const config = (over: Partial<{ username: string; apiKey: string; senderId: string }> = {}) =>
  ({
    africasTalking: { username: 'atarah', apiKey: 'key-123', senderId: 'ATARAH', ...over },
  }) as unknown as AppConfigService;

const withFetch = (c: AppConfigService, f: jest.Mock) => {
  const p = new AfricasTalkingSmsProvider(c);
  p.fetchImpl = f as unknown as typeof fetch;
  return p;
};

const ok = (statusCode = 101) =>
  ({
    ok: true,
    status: 201,
    json: async () => ({ SMSMessageData: { Recipients: [{ statusCode, status: 'Success' }] } }),
  }) as unknown as Response;

describe('AfricasTalkingSmsProvider (mocked fetch; no live send was made)', () => {
  it('posts a form to the live endpoint with the API key header only', async () => {
    const f = jest.fn().mockResolvedValue(ok());
    await withFetch(config(), f).send({
      to: '+254700000001',
      text: 'Code 123456',
    });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('https://api.africastalking.com/version1/messaging');
    expect(init.headers.apiKey).toBe('key-123');
    const body = new URLSearchParams(init.body);
    expect(body.get('to')).toBe('+254700000001');
    expect(body.get('message')).toBe('Code 123456');
    expect(body.get('from')).toBe('ATARAH');
    expect(body.get('username')).toBe('atarah');
  });

  it('uses the sandbox host for the sandbox username and omits an empty sender id', async () => {
    const f = jest.fn().mockResolvedValue(ok());
    await withFetch(config({ username: 'sandbox', senderId: '' }), f).send({
      to: '+254700000001',
      text: 'x',
    });
    expect(f.mock.calls[0][0]).toContain('api.sandbox.africastalking.com');
    expect(new URLSearchParams(f.mock.calls[0][1].body).has('from')).toBe(false);
  });

  it('throws without credentials and never calls the network', async () => {
    const f = jest.fn();
    await expect(
      withFetch(config({ apiKey: '' }), f).send({
        to: '+254700000001',
        text: 'x',
      }),
    ).rejects.toThrow(/not configured/);
    expect(f).not.toHaveBeenCalled();
  });

  it('throws on HTTP errors and on a refused recipient, without echoing the number or text', async () => {
    const http = jest.fn().mockResolvedValue({ ok: false, status: 401 } as Response);
    await expect(
      withFetch(config(), http).send({ to: '+254700000001', text: 'secret' }),
    ).rejects.toThrow(/HTTP 401/);
    const refused = jest.fn().mockResolvedValue(ok(403));
    const err = await withFetch(config(), refused)
      .send({ to: '+254700000001', text: 'secret' })
      .catch((e: Error) => e);
    expect((err as Error).message).toMatch(/status 403/);
    expect((err as Error).message).not.toMatch(/254700000001|secret/);
  });

  it('is protected by the circuit breaker: repeated failures open it and stop calling the provider', async () => {
    const f = jest.fn().mockRejectedValue(new Error('network'));
    const guarded = guardSms(withFetch(config(), f), new BreakerRegistry());
    for (let i = 0; i < 10; i++)
      await guarded.send({ to: '+254700000001', text: 'x' }).catch(() => undefined);
    await expect(guarded.send({ to: '+254700000001', text: 'x' })).rejects.toBeInstanceOf(
      CircuitOpenError,
    );
    expect(f.mock.calls.length).toBeLessThan(11);
  });
});

describe("env validation for the Africa's Talking provider", () => {
  const base = {
    ATARAH_PUBLIC_URL: 'http://localhost:3000',
    ATARAH_DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
    ATARAH_REDIS_URL: 'redis://localhost:6379',
    ATARAH_SUPABASE_URL: 'http://127.0.0.1:55321',
    ATARAH_SUPABASE_SECRET_KEY: 's'.repeat(24),
    ATARAH_SEND_SMS_HOOK_SECRET: `v1,whsec_${'d'.repeat(32)}`,
    ATARAH_METRICS_TOKEN: 'm'.repeat(30),
    ATARAH_PAYMENTS_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64'),
  };
  it('staging refuses africastalking without credentials, and refuses log', () => {
    expect(() =>
      parseEnv({ ...base, ATARAH_ENV: 'staging', ATARAH_SMS_PROVIDER: 'africastalking' }),
    ).toThrow(/AT_USERNAME|AT_API_KEY/);
    expect(() => parseEnv({ ...base, ATARAH_ENV: 'staging', ATARAH_SMS_PROVIDER: 'log' })).toThrow(
      /real SMS provider/,
    );
  });
  it('staging accepts africastalking with credentials but not the sandbox account', () => {
    const creds = { AT_USERNAME: 'atarah', AT_API_KEY: 'k'.repeat(20) };
    const env = parseEnv({
      ...base,
      ...creds,
      ATARAH_ENV: 'staging',
      ATARAH_SMS_PROVIDER: 'africastalking',
    });
    expect(env.ATARAH_SMS_PROVIDER).toBe('africastalking');
    expect(() =>
      parseEnv({
        ...base,
        ...creds,
        AT_USERNAME: 'sandbox',
        ATARAH_ENV: 'production',
        ATARAH_SMS_PROVIDER: 'africastalking',
      }),
    ).toThrow(/sandbox/);
  });
});
