/**
 * Timeouts and circuit breakers for calls to outside providers (payments, SMS, email, embeds, AI).
 *
 * A breaker counts consecutive failures. After `failureThreshold` of them it opens: calls fail at once with
 * `CircuitOpenError` instead of waiting on a provider that is down (which would tie up requests and workers). After
 * `resetAfterMs` one trial call is let through (half-open); success closes the breaker, failure opens it again.
 * Failures that are the caller's fault (a declined payment, a bad number) are not counted: pass `isFailure`.
 */
export type BreakerState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export class CircuitOpenError extends Error {
  constructor(readonly breaker: string) {
    super(`The ${breaker} service is temporarily unavailable.`);
    this.name = 'CircuitOpenError';
  }
}

export class CallTimeoutError extends Error {
  constructor(
    readonly breaker: string,
    readonly timeoutMs: number,
  ) {
    super(`The ${breaker} service did not answer within ${timeoutMs} ms.`);
    this.name = 'CallTimeoutError';
  }
}

export interface BreakerOptions {
  /** Consecutive counted failures that open the breaker. */
  failureThreshold?: number;
  /** How long the breaker stays open before one trial call. */
  resetAfterMs?: number;
  /** Per call time limit. 0 disables it. */
  timeoutMs?: number;
  /** Whether an error counts against the provider. Default: every error does. */
  isFailure?: (error: unknown) => boolean;
  /** Test seam. */
  now?: () => number;
}

export class CircuitBreaker {
  private state: BreakerState = 'CLOSED';
  private failures = 0;
  private openedAt = 0;
  private trialInFlight = false;
  private readonly threshold: number;
  private readonly resetAfterMs: number;
  private readonly timeoutMs: number;
  private readonly isFailure: (e: unknown) => boolean;
  private readonly now: () => number;

  constructor(
    readonly name: string,
    opts: BreakerOptions = {},
  ) {
    this.threshold = opts.failureThreshold ?? 5;
    this.resetAfterMs = opts.resetAfterMs ?? 30_000;
    this.timeoutMs = opts.timeoutMs ?? 15_000;
    this.isFailure = opts.isFailure ?? (() => true);
    this.now = opts.now ?? Date.now;
  }

  get current(): BreakerState {
    if (this.state === 'OPEN' && this.now() - this.openedAt >= this.resetAfterMs) {
      return 'HALF_OPEN';
    }
    return this.state;
  }

  snapshot(): { name: string; state: BreakerState; consecutiveFailures: number } {
    return { name: this.name, state: this.current, consecutiveFailures: this.failures };
  }

  async exec<T>(fn: () => Promise<T>): Promise<T> {
    const state = this.current;
    if (state === 'OPEN') throw new CircuitOpenError(this.name);
    if (state === 'HALF_OPEN') {
      // Only one trial at a time; everyone else keeps failing fast until it reports.
      if (this.trialInFlight) throw new CircuitOpenError(this.name);
      this.trialInFlight = true;
      this.state = 'HALF_OPEN';
    }
    try {
      const result = await this.withTimeout(fn);
      this.onSuccess();
      return result;
    } catch (e) {
      if (this.isFailure(e)) this.onFailure();
      else this.onSuccess(); // the provider answered; the call was refused for a reason of its own
      throw e;
    } finally {
      if (state === 'HALF_OPEN') this.trialInFlight = false;
    }
  }

  private withTimeout<T>(fn: () => Promise<T>): Promise<T> {
    if (this.timeoutMs <= 0) return fn();
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new CallTimeoutError(this.name, this.timeoutMs)),
        this.timeoutMs,
      );
      fn().then(
        (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        (e: unknown) => {
          clearTimeout(timer);
          reject(e instanceof Error ? e : new Error(String(e)));
        },
      );
    });
  }

  private onSuccess(): void {
    this.failures = 0;
    this.state = 'CLOSED';
  }

  private onFailure(): void {
    this.failures += 1;
    if (this.state === 'HALF_OPEN' || this.failures >= this.threshold) {
      this.state = 'OPEN';
      this.openedAt = this.now();
    }
  }
}

const MAX_BREAKERS = 500;

/** Named breakers shared by the whole process, so /metrics and logs can report every one. */
export class BreakerRegistry {
  private readonly breakers = new Map<string, CircuitBreaker>();

  get(name: string, opts?: BreakerOptions): CircuitBreaker {
    let b = this.breakers.get(name);
    if (!b) {
      if (this.breakers.size >= MAX_BREAKERS) this.prune();
      b = new CircuitBreaker(name, opts);
      this.breakers.set(name, b);
    }
    return b;
  }

  /** Forget breakers that are closed and healthy (per-host breakers would otherwise accumulate). */
  private prune(): void {
    for (const [k, b] of this.breakers) {
      const s = b.snapshot();
      if (s.state === 'CLOSED' && s.consecutiveFailures === 0) this.breakers.delete(k);
    }
  }

  snapshot() {
    return [...this.breakers.values()].map((b) => b.snapshot());
  }

  reset(): void {
    this.breakers.clear();
  }
}

export const breakers = new BreakerRegistry();

/** Run `fn` up to `attempts` times with exponential backoff and jitter. Stops early when `retryable` says no. */
export async function retryWithBackoff<T>(
  fn: (attempt: number) => Promise<T>,
  opts: {
    attempts?: number;
    baseDelayMs?: number;
    maxDelayMs?: number;
    retryable?: (e: unknown) => boolean;
    sleep?: (ms: number) => Promise<void>;
    random?: () => number;
  } = {},
): Promise<T> {
  const attempts = opts.attempts ?? 3;
  const base = opts.baseDelayMs ?? 200;
  const max = opts.maxDelayMs ?? 5_000;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const random = opts.random ?? Math.random;
  let last: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn(i);
    } catch (e) {
      last = e;
      if (i === attempts || e instanceof CircuitOpenError || opts.retryable?.(e) === false) break;
      const delay = Math.min(max, base * 2 ** (i - 1));
      await sleep(Math.round(delay / 2 + random() * (delay / 2)));
    }
  }
  throw last;
}
