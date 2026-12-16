import { Injectable, Logger } from '@nestjs/common';
import { AppConfigService } from '../config/app-config.service';
import { type SmsMessage, type SmsProvider } from './messaging';

const LIVE_URL = 'https://api.africastalking.com/version1/messaging';
const SANDBOX_URL = 'https://api.sandbox.africastalking.com/version1/messaging';

/** Africa's Talking status codes that mean the message was accepted for delivery (101 Sent, 100 Processed, 102 Queued). */
const ACCEPTED = new Set([100, 101, 102]);

/**
 * Africa's Talking SMS adapter (DEC-279, recommended default for Kenya). Plain `fetch`, no SDK. Credentials come only from
 * the environment (`AT_USERNAME`, `AT_API_KEY`, optional `AT_SENDER_ID`). Wrapped by `guardSms` (circuit breaker) in
 * `MessagingModule`. Never logs the message text or the full number.
 */
@Injectable()
export class AfricasTalkingSmsProvider implements SmsProvider {
  private readonly logger = new Logger('AfricasTalkingSms');

  /** Replaced in tests only. */
  fetchImpl: typeof fetch = (...a) => fetch(...a);

  constructor(private readonly config: AppConfigService) {}

  async send(message: SmsMessage): Promise<void> {
    const { username, apiKey, senderId } = this.config.africasTalking;
    if (!username || !apiKey) throw new Error("Africa's Talking credentials are not configured.");
    const body = new URLSearchParams({ username, to: message.to, message: message.text });
    if (senderId) body.set('from', senderId);

    const res = await this.fetchImpl(username === 'sandbox' ? SANDBOX_URL : LIVE_URL, {
      method: 'POST',
      headers: {
        apiKey,
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      this.logger.warn(`Africa's Talking answered HTTP ${res.status}`);
      throw new Error(`SMS provider error (HTTP ${res.status})`);
    }
    const json = (await res.json().catch(() => null)) as {
      SMSMessageData?: { Recipients?: { statusCode?: number; status?: string }[] };
    } | null;
    const recipient = json?.SMSMessageData?.Recipients?.[0];
    if (!recipient || !ACCEPTED.has(Number(recipient.statusCode))) {
      const code = recipient?.statusCode ?? 'none';
      this.logger.warn(`Africa's Talking refused the message (status ${code})`);
      throw new Error(`SMS provider refused the message (status ${code})`);
    }
  }
}
