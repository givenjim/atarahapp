/** Cookie consent (P3-M4). Essential cookies need no consent; analytics load only after an explicit "accept". */
export const CONSENT_COOKIE = 'atarah_consent';
export type Consent = 'analytics' | 'essential';

export const parseConsent = (cookieHeader: string | undefined | null): Consent | null => {
  for (const part of (cookieHeader ?? '').split(';')) {
    const [name, value] = part.trim().split('=');
    if (name === CONSENT_COOKIE && (value === 'analytics' || value === 'essential')) return value;
  }
  return null;
};

/** The cookie string to store a choice for 6 months. */
export const consentCookie = (c: Consent): string =>
  `${CONSENT_COOKIE}=${c}; Max-Age=${60 * 60 * 24 * 182}; Path=/; SameSite=Lax`;

/** Analytics may run only with an explicit opt-in. */
export const analyticsAllowed = (c: Consent | null): boolean => c === 'analytics';
