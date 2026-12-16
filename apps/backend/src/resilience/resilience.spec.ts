import { type EmailProvider } from '../messaging/messaging';
import { type PaymentProvider, ProviderError } from '../payments/providers/payment-provider';
import {
  BreakerRegistry,
  CallTimeoutError,
  CircuitBreaker,
  CircuitOpenError,
  retryWithBackoff,
} from './circuit-breaker';
import { embedsBreaker, guardEmail, guardPaymentProvider } from './guarded-providers';

const boom = () => Promise.reject(new Error('down'));

describe('CircuitBreaker', () => {
  it('opens after the threshold of consecutive failures and then fails fast without calling the provider', async () => {
    const b = new CircuitBreaker('t', { failureThreshold: 3, timeoutMs: 0 });
    const fn = jest.fn(boom);
    for (let i = 0; i < 3; i++) await expect(b.exec(fn)).rejects.toThrow('down');
    expect(b.current).toBe('OPEN');
    await expect(b.exec(fn)).rejects.toBeInstanceOf(CircuitOpenError);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('a success resets the failure count', async () => {
    const b = new CircuitBreaker('t', { failureThreshold: 3, timeoutMs: 0 });
    await expect(b.exec(boom)).rejects.toThrow();
    await expect(b.exec(boom)).rejects.toThrow();
    await b.exec(() => Promise.resolve(1));
    await expect(b.exec(boom)).rejects.toThrow();
    await expect(b.exec(boom)).rejects.toThrow();
    expect(b.current).toBe('CLOSED');
  });

  it('lets one trial through after the reset time; success closes, failure reopens', async () => {
    let now = 1_000;
    const b = new CircuitBreaker('t', {
      failureThreshold: 1,
      resetAfterMs: 500,
      timeoutMs: 0,
      now: () => now,
    });
    await expect(b.exec(boom)).rejects.toThrow('down');
    expect(b.current).toBe('OPEN');
    now += 500;
    expect(b.current).toBe('HALF_OPEN');
    await expect(b.exec(boom)).rejects.toThrow('down'); // the trial fails
    expect(b.current).toBe('OPEN');
    now += 500;
    await expect(b.exec(() => Promise.resolve('ok'))).resolves.toBe('ok');
    expect(b.current).toBe('CLOSED');
  });

  it('allows only one trial call while half open', async () => {
    let now = 0;
    const b = new CircuitBreaker('t', {
      failureThreshold: 1,
      resetAfterMs: 10,
      timeoutMs: 0,
      now: () => now,
    });
    await expect(b.exec(boom)).rejects.toThrow();
    now = 10;
    let release!: () => void;
    const slow = b.exec(() => new Promise<void>((r) => (release = r)));
    await expect(b.exec(() => Promise.resolve())).rejects.toBeInstanceOf(CircuitOpenError);
    release();
    await slow;
    expect(b.current).toBe('CLOSED');
  });

  it('times a slow call out and counts it as a failure', async () => {
    jest.useFakeTimers();
    try {
      const b = new CircuitBreaker('slow', { failureThreshold: 1, timeoutMs: 100 });
      const p = b.exec(() => new Promise<void>(() => undefined));
      const assertion = expect(p).rejects.toBeInstanceOf(CallTimeoutError);
      await jest.advanceTimersByTimeAsync(100);
      await assertion;
      expect(b.current).toBe('OPEN');
    } finally {
      jest.useRealTimers();
    }
  });

  it('does not count failures the caller asked it to ignore', async () => {
    const b = new CircuitBreaker('t', {
      failureThreshold: 1,
      timeoutMs: 0,
      isFailure: (e) => !(e instanceof TypeError),
    });
    await expect(b.exec(() => Promise.reject(new TypeError('bad input')))).rejects.toThrow();
    expect(b.current).toBe('CLOSED');
  });
});

describe('BreakerRegistry', () => {
  it('returns the same breaker per name and reports every state', async () => {
    const r = new BreakerRegistry();
    expect(r.get('a')).toBe(r.get('a'));
    await expect(r.get('b', { failureThreshold: 1, timeoutMs: 0 }).exec(boom)).rejects.toThrow();
    expect(r.snapshot()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'a', state: 'CLOSED' }),
        expect.objectContaining({ name: 'b', state: 'OPEN' }),
      ]),
    );
  });
});

describe('retryWithBackoff', () => {
  it('retries with growing, jittered delays and returns the first success', async () => {
    const delays: number[] = [];
    let calls = 0;
    const result = await retryWithBackoff(
      async () => {
        calls += 1;
        if (calls < 3) throw new Error('flaky');
        return 'done';
      },
      {
        attempts: 5,
        baseDelayMs: 100,
        sleep: (ms) => {
          delays.push(ms);
          return Promise.resolve();
        },
        random: () => 1,
      },
    );
    expect(result).toBe('done');
    expect(delays).toEqual([100, 200]);
  });

  it('gives up after the attempts, and never retries an open circuit or a non-retryable error', async () => {
    const sleep = jest.fn(() => Promise.resolve());
    const fn = jest.fn(boom);
    await expect(retryWithBackoff(fn, { attempts: 3, sleep })).rejects.toThrow('down');
    expect(fn).toHaveBeenCalledTimes(3);

    const open = jest.fn(() => Promise.reject(new CircuitOpenError('x')));
    await expect(retryWithBackoff(open, { attempts: 3, sleep })).rejects.toBeInstanceOf(
      CircuitOpenError,
    );
    expect(open).toHaveBeenCalledTimes(1);

    const refused = jest.fn(boom);
    await expect(
      retryWithBackoff(refused, { attempts: 3, sleep, retryable: () => false }),
    ).rejects.toThrow();
    expect(refused).toHaveBeenCalledTimes(1);
  });
});

describe('guarded providers', () => {
  it('a payment provider that keeps failing is cut off, but a refusal does not count as an outage', async () => {
    const r = new BreakerRegistry();
    const initiate = jest.fn(() => Promise.reject(new ProviderError('Could not reach M-Pesa.')));
    const inner = {
      key: 'MPESA_DARAJA',
      method: 'MPESA',
      isConfigured: () => true,
      initiate,
      queryStatus: jest.fn(),
      refund: jest.fn(),
      verifyWebhook: () => true,
      parseWebhook: () => null,
    } as unknown as PaymentProvider;
    const guarded = guardPaymentProvider(inner, r);
    expect(guarded.verifyWebhook({ headers: {}, body: {} })).toBe(true);
    for (let i = 0; i < 5; i++) await expect(guarded.initiate({} as never)).rejects.toThrow();
    await expect(guarded.initiate({} as never)).rejects.toBeInstanceOf(CircuitOpenError);
    expect(initiate).toHaveBeenCalledTimes(5);

    const r2 = new BreakerRegistry();
    const refusing = {
      ...inner,
      initiate: jest.fn(() => Promise.reject(new ProviderError('Declined.', false))),
    } as unknown as PaymentProvider;
    const g2 = guardPaymentProvider(refusing, r2);
    for (let i = 0; i < 8; i++) await expect(g2.initiate({} as never)).rejects.toThrow('Declined');
    expect(r2.snapshot()[0]?.state).toBe('CLOSED');
  });

  it('email goes through a breaker that opens when the provider is down', async () => {
    const r = new BreakerRegistry();
    const send = jest.fn(boom);
    const email = guardEmail({ send } as EmailProvider, r);
    for (let i = 0; i < 5; i++) await expect(email.send({} as never)).rejects.toThrow('down');
    await expect(email.send({} as never)).rejects.toBeInstanceOf(CircuitOpenError);
  });

  it('embeds are guarded per host and a refused address is not an outage', async () => {
    const r = new BreakerRegistry();
    const a = embedsBreaker('Slow.example', r);
    expect(embedsBreaker('slow.example', r)).toBe(a);
    expect(embedsBreaker('other.example', r)).not.toBe(a);
    const unsafe = Object.assign(new Error('private'), { name: 'UnsafeUrlError' });
    for (let i = 0; i < 6; i++) await expect(a.exec(() => Promise.reject(unsafe))).rejects.toThrow();
    expect(a.current).toBe('CLOSED');
  });
});
