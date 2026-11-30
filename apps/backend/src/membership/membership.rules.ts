import { type MembershipSource, type MembershipStatus } from '@prisma/client';

export const DAY_MS = 24 * 3600 * 1000;

/** Calendar months in UTC, clamped to the end of a short month (31 Jan + 1 month = 28 or 29 Feb). */
export function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export interface LiveCheck {
  status: MembershipStatus;
  currentPeriodEnd: Date | null;
}

/** Same rule AccessService uses for entitlements: who is entitled to Pro right now. */
export function isEntitled(m: LiveCheck, now: Date, graceDays: number): boolean {
  const end = m.currentPeriodEnd;
  switch (m.status) {
    case 'ACTIVE':
      return end === null || end > now;
    case 'CANCELLED':
      return end !== null && end > now;
    case 'PAST_DUE':
      return end !== null && now.getTime() <= end.getTime() + graceDays * DAY_MS;
    default:
      return false;
  }
}

export type LifecycleStep = 'REMIND' | 'PAST_DUE' | 'EXPIRE' | 'NONE';

/**
 * What the lifecycle job does with one membership at `now`:
 *  - ACTIVE past its end: a paid plan goes PAST_DUE (3 days to pay), anything else (scholarship, admin grant) expires;
 *  - PAST_DUE past the grace period, or CANCELLED past its end: EXPIRED;
 *  - ACTIVE inside the reminder window and not yet reminded: REMIND.
 */
export function lifecycleStep(
  m: LiveCheck & { source: MembershipSource; renewalReminderSentAt: Date | null },
  now: Date,
  opts: { graceDays: number; reminderDays: number },
): LifecycleStep {
  const end = m.currentPeriodEnd;
  if (!end) return 'NONE';
  switch (m.status) {
    case 'ACTIVE':
      if (end <= now) return m.source === 'PAID' ? 'PAST_DUE' : 'EXPIRE';
      if (!m.renewalReminderSentAt && end.getTime() - now.getTime() <= opts.reminderDays * DAY_MS) {
        return 'REMIND';
      }
      return 'NONE';
    case 'PAST_DUE':
      return now.getTime() > end.getTime() + opts.graceDays * DAY_MS ? 'EXPIRE' : 'NONE';
    case 'CANCELLED':
      return end <= now ? 'EXPIRE' : 'NONE';
    default:
      return 'NONE';
  }
}

/** The member's paid price as shown to people: "KES 1,200/month". */
export function priceLabel(minor: number, currency: string): string {
  const major = minor / 100;
  const text = major.toLocaleString('en-KE', {
    minimumFractionDigits: Number.isInteger(major) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${currency} ${text}/month`;
}
