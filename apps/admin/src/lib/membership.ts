/** Pure helpers for the Memberships screens (no server imports). Amounts are minor units (KES cents). */

export const REASON_MIN = 3;
export const REASON_MAX = 500;

export const MEMBERSHIP_STATUSES = ['ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED'] as const;
export const MEMBERSHIP_SOURCES = ['PAID', 'SCHOLARSHIP', 'ADMIN_GRANT', 'PARTNER'] as const;
export const SCHOLARSHIP_STATUSES = ['SUBMITTED', 'APPROVED', 'REJECTED', 'WITHDRAWN'] as const;

export const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Active',
  PAST_DUE: 'Payment due',
  CANCELLED: 'Cancelled (runs to period end)',
  EXPIRED: 'Ended',
};

export const STATUS_TONE: Record<string, '' | 'success' | 'warning' | 'danger'> = {
  ACTIVE: 'success',
  PAST_DUE: 'warning',
  CANCELLED: 'warning',
  EXPIRED: '',
};

export const SOURCE_LABEL: Record<string, string> = {
  PAID: 'Paid',
  SCHOLARSHIP: 'Scholarship',
  ADMIN_GRANT: 'Staff grant',
  PARTNER: 'Partner',
};

export const SCHOLARSHIP_STATUS_LABEL: Record<string, string> = {
  SUBMITTED: 'Waiting for review',
  APPROVED: 'Approved',
  REJECTED: 'Not approved',
  WITHDRAWN: 'Withdrawn',
};

export const SCHOLARSHIP_CATEGORY_LABEL: Record<string, string> = {
  STUDENT: 'Student',
  PROGRAMME_PARTICIPANT: 'Programme participant',
  OTHER: 'Other',
};

export const EVENT_LABEL: Record<string, string> = {
  STARTED: 'Pro started (paid)',
  RENEWED: 'Renewed (paid)',
  REMINDER_SENT: 'Renewal reminder sent',
  PAST_DUE: 'Payment overdue, grace period began',
  EXPIRED: 'Pro ended',
  CANCELLED: 'Cancelled by the member',
  RESUMED: 'Cancellation undone by the member',
  GRANTED: 'Granted',
  REVOKED: 'Revoked by staff',
  EXTENDED: 'Extended by staff',
  REFUNDED: 'Ended by a full refund',
};

export const statusLabel = (s: string): string => STATUS_LABEL[s] ?? s;
export const statusTone = (s: string): '' | 'success' | 'warning' | 'danger' =>
  STATUS_TONE[s] ?? '';

/** `KES 1,200` or `KES 1,200.50`. */
export function formatMoney(amountMinor: number, currency = 'KES'): string {
  const abs = Math.abs(amountMinor);
  const whole = Math.trunc(abs / 100).toLocaleString('en-US');
  const cents = abs % 100;
  return `${amountMinor < 0 ? '-' : ''}${currency} ${whole}${cents ? `.${String(cents).padStart(2, '0')}` : ''}`;
}

/** Shillings typed by staff (whole numbers only: M-Pesa takes whole shillings) as minor units, or null. */
export function parsePriceShillings(input: string): number | null {
  const t = input.trim().replace(/,/g, '');
  if (!/^\d+$/.test(t)) return null;
  const minor = Number(t) * 100;
  return minor >= 10_000 && minor <= 10_000_000 ? minor : null;
}

export function validateReason(reason: string): string | null {
  const r = reason.trim();
  if (r.length < REASON_MIN) return `Give a reason of at least ${REASON_MIN} characters.`;
  if (r.length > REASON_MAX) return `The reason is too long (${REASON_MAX} characters at most).`;
  return null;
}

export function validateGrant(i: {
  userId: string;
  months: string;
  reason: string;
}): string | null {
  if (!isUuid(i.userId)) return 'Paste the member id (open the member in Users and copy it).';
  const months = Number(i.months);
  if (!Number.isInteger(months) || months < 1 || months > 24)
    return 'Months must be a whole number from 1 to 24.';
  return validateReason(i.reason);
}

export function validateExtend(i: { days: string; reason: string }): string | null {
  const days = Number(i.days);
  if (!Number.isInteger(days) || days < 1 || days > 366)
    return 'Days must be a whole number from 1 to 366.';
  return validateReason(i.reason);
}

export function validatePrice(i: { price: string; reason: string }): string | null {
  if (parsePriceShillings(i.price) === null) {
    return 'Enter the monthly price in whole shillings, from 100 to 100,000.';
  }
  return validateReason(i.reason);
}

/** What a failed call means for staff. */
export function membershipMessage(status: number | undefined, message: string): string {
  if (status === 403) return 'You do not have permission to manage memberships.';
  if (status === 404) return 'That record no longer exists.';
  return message;
}

export const isUuid = (v: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v.trim());
