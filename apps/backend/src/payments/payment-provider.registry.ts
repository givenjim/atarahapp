import { Inject, Injectable } from '@nestjs/common';
import { type PaymentMethod, type PaymentProviderKey } from '@prisma/client';
import { guardPaymentProvider } from '../resilience/guarded-providers';
import { PAYMENT_PROVIDERS, type PaymentProvider } from './providers/payment-provider';

/** Finds the adapter for a payment method or a provider key. Tests replace the `PAYMENT_PROVIDERS` token with a fake. */
@Injectable()
export class PaymentProviderRegistry {
  private readonly providers: PaymentProvider[];

  /** Every adapter is wrapped in a timeout and circuit breaker (P3-M5): a provider outage fails fast. */
  constructor(@Inject(PAYMENT_PROVIDERS) providers: PaymentProvider[]) {
    this.providers = providers.map((p) => guardPaymentProvider(p));
  }

  forMethod(method: PaymentMethod): PaymentProvider | undefined {
    return this.providers.find((p) => p.method === method);
  }

  forKey(key: PaymentProviderKey): PaymentProvider | undefined {
    return this.providers.find((p) => p.key === key);
  }

  all(): PaymentProvider[] {
    return [...this.providers];
  }
}
