/** Pure helpers for the Mentorship admin screens (no server imports): labels, messages, money, validation. */

export const APPLICATION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN'] as const;
export const MENTOR_STATUSES = ['APPROVED', 'PAUSED', 'REMOVED'] as const;

export const titleCase = (v: string): string =>
  v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' ');

export const statusTone = (status: string): string => {
  switch (status) {
    case 'APPROVED':
      return 'success';
    case 'PENDING':
    case 'PAUSED':
      return 'warning';
    case 'REJECTED':
    case 'REMOVED':
      return 'danger';
    default:
      return '';
  }
};

/** "KES 1,500" from minor units (cents). */
export function formatMoney(minor: number, currency = 'KES'): string {
  const major = minor / 100;
  const text = Number.isInteger(major)
    ? major.toLocaleString('en-KE')
    : major.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${currency} ${text}`;
}

export const MIN_REASON = 3;

/** A reason is needed to reject an application and to pause, resume or remove a mentor. */
export const reasonProblem = (reason: string): string | null =>
  reason.trim().length >= MIN_REASON ? null : 'Say why, in at least a few words.';

export function mentorshipMessage(status: number | undefined, message: string): string {
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 404) return 'That application, mentor or session type no longer exists.';
  if (status === 409) return message || 'That is not possible in the current state.';
  return message;
}

export const BOOKING_STATUSES = [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED_BY_MENTEE',
  'CANCELLED_BY_MENTOR',
  'DECLINED_BY_MENTOR',
  'NO_SHOW',
  'PAYMENT_FAILED',
] as const;

export const bookingStatusLabel = (s: string): string =>
  s === 'DECLINED_BY_MENTOR' ? 'Declined by mentor' : titleCase(s);

export const bookingTone = (s: string): string => {
  switch (s) {
    case 'CONFIRMED':
    case 'COMPLETED':
      return 'success';
    case 'PENDING_PAYMENT':
      return 'warning';
    case 'CANCELLED_BY_MENTEE':
    case 'CANCELLED_BY_MENTOR':
    case 'DECLINED_BY_MENTOR':
    case 'NO_SHOW':
    case 'PAYMENT_FAILED':
      return 'danger';
    default:
      return '';
  }
};

/** Bookings staff can still cancel. */
export const canCancelBooking = (s: string): boolean =>
  s === 'CONFIRMED' || s === 'PENDING_PAYMENT';
/** Only a confirmed session can be marked as a no-show. */
export const canRecordNoShow = (s: string): boolean => s === 'CONFIRMED';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** A `YYYY-MM-DD` query value that is a real calendar date, else undefined. */
export function dateParam(v: string | undefined): string | undefined {
  if (!v || !DATE_ONLY.test(v)) return undefined;
  return Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()) ? undefined : v;
}

/** What a payment still allows to be refunded: paid less already refunded. */
export const refundableOf = (
  p: { amountMinor: number; refundedMinor: number } | null | undefined,
) => (p ? Math.max(0, p.amountMinor - p.refundedMinor) : 0);

export const when = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleString('en-KE') : '—';
