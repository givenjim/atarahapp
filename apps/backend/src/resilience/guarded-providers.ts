import { type EmailProvider, type SmsProvider } from '../messaging/messaging';
import { type PaymentProvider, ProviderError } from '../payments/providers/payment-provider';
import { type BreakerRegistry, breakers } from './circuit-breaker';

/** Breaker names (also the labels in logs and metrics). */
export const BREAKER = {
  email: 'email',
  sms: 'sms',
  embeds: 'embeds',
  ai: 'ai',
  payment: (key: string) => `payments:${key}`,
} as const;

/** The provider answered and refused: a business outcome, not an outage, so it does not trip the breaker. */
const providerOutage = (e: unknown): boolean => !(e instanceof ProviderError && !e.retryable);

export function guardEmail(
  inner: EmailProvider,
  registry: BreakerRegistry = breakers,
): EmailProvider {
  const b = registry.get(BREAKER.email, { timeoutMs: 20_000 });
  return { send: (m) => b.exec(() => inner.send(m)) };
}

export function guardSms(inner: SmsProvider, registry: BreakerRegistry = breakers): SmsProvider {
  const b = registry.get(BREAKER.sms, { timeoutMs: 15_000 });
  return { send: (m) => b.exec(() => inner.send(m)) };
}

/**
 * Wraps the network calls of a payment provider (initiate, queryStatus, refund). Webhook verification and parsing are
 * local and synchronous, so they pass straight through.
 */
export function guardPaymentProvider(
  inner: PaymentProvider,
  registry: BreakerRegistry = breakers,
): PaymentProvider {
  const b = registry.get(BREAKER.payment(inner.key), {
    timeoutMs: 20_000,
    failureThreshold: 5,
    resetAfterMs: 30_000,
    isFailure: providerOutage,
  });
  return {
    key: inner.key,
    method: inner.method,
    isConfigured: () => inner.isConfigured(),
    initiate: (i) => b.exec(() => inner.initiate(i)),
    queryStatus: (r) => b.exec(() => inner.queryStatus(r)),
    refund: (i) => b.exec(() => inner.refund(i)),
    verifyWebhook: (r) => inner.verifyWebhook(r),
    parseWebhook: (body) => inner.parseWebhook(body),
  };
}

/**
 * The seam for the AI layer (P3-M1 builds the real adapter). Anything that calls a model provider goes through
 * `aiBreaker().exec(...)`, so a provider outage fails fast and the feature falls back to its non-AI behaviour.
 */
export function aiBreaker(registry: BreakerRegistry = breakers) {
  return registry.get(BREAKER.ai, {
    timeoutMs: 30_000,
    failureThreshold: 4,
    resetAfterMs: 45_000,
  });
}

/**
 * Link previews and link-health probes. The breaker is per host: one dead site must not stop previews of every
 * other site, but a host that keeps timing out is left alone for a few minutes.
 */
export function embedsBreaker(host: string, registry: BreakerRegistry = breakers) {
  return registry.get(`${BREAKER.embeds}:${host.toLowerCase()}`, {
    timeoutMs: 12_000,
    failureThreshold: 3,
    resetAfterMs: 5 * 60_000,
    // A refused address (private network, bad URL) is the member's input, not the host being down.
    isFailure: (e) => !(e instanceof Error && e.name === 'UnsafeUrlError'),
  });
}
