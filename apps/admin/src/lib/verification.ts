/** Pure helpers for the verification reviewer workspace (no server imports): labels, tones, messages, validation. */

export const SUBJECT_TYPES = [
  'CREATIVE_IDENTITY',
  'SKILL',
  'SELLER',
  'OPPORTUNITY_PROVIDER',
  'MENTOR',
] as const;
export type SubjectType = (typeof SUBJECT_TYPES)[number];

export const CASE_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'VERIFIED',
  'REJECTED',
  'EXPIRED',
  'REVOKED',
] as const;

export const SUBJECT_LABELS: Record<SubjectType, string> = {
  CREATIVE_IDENTITY: 'Verified Creative',
  SKILL: 'Skill',
  SELLER: 'Seller',
  OPPORTUNITY_PROVIDER: 'Opportunity provider',
  MENTOR: 'Mentor',
};

export const titleCase = (v: string): string =>
  v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' ');

export const statusTone = (status: string): string => {
  switch (status) {
    case 'VERIFIED':
      return 'success';
    case 'SUBMITTED':
    case 'UNDER_REVIEW':
      return 'warning';
    case 'REJECTED':
    case 'REVOKED':
    case 'EXPIRED':
      return 'danger';
    default:
      return '';
  }
};

/** "3 d 4 h" from hours; "5 h" under a day. */
export function ageLabel(hours: number): string {
  if (hours < 1) return 'under 1 h';
  if (hours < 24) return `${hours} h`;
  const d = Math.floor(hours / 24);
  const h = hours % 24;
  return h === 0 ? `${d} d` : `${d} d ${h} h`;
}

export const MIN_NOTE = 10;

/** Feedback the applicant reads (reject, request more, revoke) has to be a real sentence. */
export const feedbackProblem = (text: string): string | null =>
  text.trim().length >= MIN_NOTE
    ? null
    : `Write at least ${MIN_NOTE} characters the applicant can act on.`;

/** An expiry date for the badge: empty means "use the platform default"; otherwise it must be a future date. */
export function expiryProblem(value: string, now = new Date()): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Choose a valid date.';
  if (d <= now) return 'The expiry date must be in the future.';
  const max = new Date(now);
  max.setUTCMonth(max.getUTCMonth() + 24);
  return d > max ? 'The badge can be valid for 24 months at most.' : null;
}

export function verificationMessage(status: number | undefined, message: string): string {
  if (status === 403) return message || 'You do not have permission to do that.';
  if (status === 404) return 'That case no longer exists.';
  if (status === 409) return message || 'That is not possible in the current state.';
  return message;
}

export type ActionKind = 'approve' | 'reject' | 'request-info' | 'revoke';
