/** Pure booking rules (P2-M5): refunds, reminders, join window, fees and the calendar file. No I/O, so they are unit tested. */

export interface MentorshipRules {
  freeCancellationHours: number;
  lateRefundPercent: number;
  holdMinutes: number;
  serviceFeeMinor: number;
  commissionPercent: number;
  joinWindowMinutes: number;
}

/** Fallbacks only; the live values come from PlatformSetting (seeded). */
export const DEFAULT_RULES: MentorshipRules = {
  freeCancellationHours: 24,
  lateRefundPercent: 50,
  holdMinutes: 10,
  serviceFeeMinor: 0,
  commissionPercent: 0,
  joinWindowMinutes: 15,
};

export const RESCHEDULE_NOTICE_HOURS = 24;
/** A confirmed session becomes COMPLETED this long after it ended (admin can still resolve a no-show). */
export const COMPLETE_AFTER_END_MINUTES = 60;
export const MAX_ACTIVE_HOLDS_PER_MEMBER = 3;
const HOUR = 3_600_000;
const MINUTE = 60_000;

export interface Refund {
  percent: number;
  amountMinor: number;
}

const portion = (amountMinor: number, percent: number): number =>
  Math.floor((amountMinor * percent) / 100);

/** Mentee cancels: free (100%) up to the free window before the start, then the late percentage. */
export function menteeCancellationRefund(
  paidMinor: number,
  startsAt: Date,
  now: Date,
  rules: Pick<MentorshipRules, 'freeCancellationHours' | 'lateRefundPercent'>,
): Refund {
  const hoursLeft = (startsAt.getTime() - now.getTime()) / HOUR;
  const percent = hoursLeft >= rules.freeCancellationHours ? 100 : rules.lateRefundPercent;
  return { percent, amountMinor: portion(paidMinor, percent) };
}

/** Mentor cancels, mentor declines, or the mentor does not show up: always everything. */
export const fullRefund = (paidMinor: number): Refund => ({ percent: 100, amountMinor: paidMinor });

export const canReschedule = (startsAt: Date, now: Date): boolean =>
  startsAt.getTime() - now.getTime() >= RESCHEDULE_NOTICE_HOURS * HOUR;

/** Join call is available from `joinWindowMinutes` before the start until the session ends. */
export function canJoin(
  startsAt: Date,
  endsAt: Date,
  now: Date,
  rules: Pick<MentorshipRules, 'joinWindowMinutes'>,
): boolean {
  return (
    now.getTime() >= startsAt.getTime() - rules.joinWindowMinutes * MINUTE &&
    now.getTime() < endsAt.getTime()
  );
}

/** What the platform keeps of a payment: the service fee plus the commission on the session price. */
export function platformFee(
  priceMinor: number,
  feeMinor: number,
  commissionPercent: number,
): number {
  return feeMinor + Math.round((priceMinor * commissionPercent) / 100);
}

export type ReminderKind = '24h' | '1h';

/**
 * Which reminders are due now for a confirmed booking. The 24 hour reminder only goes to sessions that were booked
 * (or rescheduled) more than 24 hours ahead, and never once the 1 hour window has begun.
 */
export function dueReminders(
  b: {
    startsAt: Date;
    scheduledAt: Date | null;
    reminder24SentAt: Date | null;
    reminder1SentAt: Date | null;
  },
  now: Date,
): ReminderKind[] {
  const out: ReminderKind[] = [];
  const untilStart = b.startsAt.getTime() - now.getTime();
  if (untilStart <= 0) return out;
  const bookedAhead = b.scheduledAt ? b.startsAt.getTime() - b.scheduledAt.getTime() : 0;
  if (
    !b.reminder24SentAt &&
    untilStart <= 24 * HOUR &&
    untilStart > HOUR &&
    bookedAhead > 24 * HOUR
  )
    out.push('24h');
  if (!b.reminder1SentAt && untilStart <= HOUR && bookedAhead > HOUR) out.push('1h');
  return out;
}

const icsStamp = (d: Date): string =>
  d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
const icsText = (s: string): string =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** An RFC 5545 calendar file for one session. Lines are folded at 75 octets. */
export function buildIcs(e: {
  uid: string;
  startsAt: Date;
  endsAt: Date;
  title: string;
  description: string;
  location?: string | null;
  now?: Date;
}): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Luxaion Creatives//Atarah//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${e.uid}@atarah.app`,
    `DTSTAMP:${icsStamp(e.now ?? new Date())}`,
    `DTSTART:${icsStamp(e.startsAt)}`,
    `DTEND:${icsStamp(e.endsAt)}`,
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(e.description)}`,
    ...(e.location ? [`LOCATION:${icsText(e.location)}`] : []),
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Mentorship session in one hour',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const fold = (l: string): string => {
    const chunks: string[] = [];
    let rest = l;
    while (Buffer.byteLength(rest) > 75) {
      let n = 75;
      while (Buffer.byteLength(rest.slice(0, n)) > 75) n -= 1;
      chunks.push(rest.slice(0, n));
      rest = ` ${rest.slice(n)}`;
    }
    chunks.push(rest);
    return chunks.join('\r\n');
  };
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
