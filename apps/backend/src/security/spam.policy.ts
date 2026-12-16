/**
 * Heuristics for spam and fake-account behaviour in posts and comments (P3-M6, Master Prompt §7.4 abuse controls).
 * Pure functions: the signals are gathered by AbuseService and the thresholds come from platform settings.
 * BLOCK refuses the content with a plain message; FLAG lets it through and raises it for staff review.
 */
export interface SpamLimits {
  /** Posts or comments by one member in 10 minutes (including this one) at which we refuse. */
  burst10Min: number;
  /** In one hour. */
  burstHour: number;
  /** Identical text already sent by the member in the last 24 hours at which we refuse. */
  duplicates: number;
  /** Links in one item at which a young account is refused. */
  newAccountLinks: number;
  /** An account younger than this many hours counts as new. */
  newAccountHours: number;
}

export const DEFAULT_SPAM_LIMITS: SpamLimits = {
  burst10Min: 8,
  burstHour: 20,
  duplicates: 2,
  newAccountLinks: 3,
  newAccountHours: 24,
};

export interface SpamSignals {
  body: string;
  accountAgeHours: number;
  /** Items by this member in the last 10 minutes, not counting the one being assessed. */
  recent10Min: number;
  recentHour: number;
  /** Identical bodies by this member in the last 24 hours. */
  duplicatesDay: number;
}

export type SpamAction = 'ALLOW' | 'FLAG' | 'BLOCK';
export interface SpamVerdict {
  action: SpamAction;
  reasons: string[];
}

export function countLinks(text: string): number {
  return (text.match(/\b(?:https?:\/\/|www\.)\S+/gi) ?? []).length;
}

export function normaliseForDuplicate(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** True for a long run of one character ("aaaaaaaaaaaa", "!!!!!!!!!!!!") or shouting in a long message. */
function looksNoisy(text: string): boolean {
  if (/(.)\1{11,}/u.test(text)) return true;
  const letters = text.replace(/[^A-Za-z]/g, '');
  return letters.length >= 40 && letters === letters.toUpperCase();
}

export function assessContent(
  s: SpamSignals,
  limits: SpamLimits = DEFAULT_SPAM_LIMITS,
): SpamVerdict {
  const block: string[] = [];
  const flag: string[] = [];
  const links = countLinks(s.body);
  const isNew = s.accountAgeHours < limits.newAccountHours;

  if (s.recent10Min + 1 >= limits.burst10Min) block.push('burst_10_minutes');
  if (s.recentHour + 1 >= limits.burstHour) block.push('burst_hour');
  if (s.duplicatesDay >= limits.duplicates) block.push('repeated_text');
  if (isNew && links >= limits.newAccountLinks) block.push('new_account_many_links');

  if (isNew && links >= 1 && s.recent10Min >= 3) flag.push('new_account_link_burst');
  if (isNew && links >= 2) flag.push('new_account_links');
  if (s.duplicatesDay >= 1 && links >= 1) flag.push('repeated_link_text');
  if (looksNoisy(s.body)) flag.push('noisy_text');

  if (block.length > 0) return { action: 'BLOCK', reasons: [...block, ...flag] };
  if (flag.length > 0) return { action: 'FLAG', reasons: flag };
  return { action: 'ALLOW', reasons: [] };
}

/** Sign-up clusters: many accounts from one e-mail domain in a short window, or one disposable domain. */
export interface SignupCluster {
  domain: string;
  count: number;
  reason: 'disposable_domain' | 'domain_burst';
}

/** A small, conservative list. Staff can extend it with the `abuse.disposable_email_domains` setting. */
export const DEFAULT_DISPOSABLE_DOMAINS = [
  'mailinator.com',
  'guerrillamail.com',
  '10minutemail.com',
  'tempmail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'getnada.com',
];

/** Common providers never count as a "burst" on their own: thousands of real people use them. */
const COMMON_PROVIDERS = new Set([
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'live.com',
  'proton.me',
  'protonmail.com',
]);

export function findSignupClusters(
  emails: Array<string | null>,
  opts: { burstThreshold: number; disposable: string[] },
): SignupCluster[] {
  const counts = new Map<string, number>();
  for (const e of emails) {
    const domain = e?.split('@')[1]?.toLowerCase();
    if (domain) counts.set(domain, (counts.get(domain) ?? 0) + 1);
  }
  const disposable = new Set(opts.disposable.map((d) => d.toLowerCase()));
  const out: SignupCluster[] = [];
  for (const [domain, count] of counts) {
    if (disposable.has(domain)) out.push({ domain, count, reason: 'disposable_domain' });
    else if (!COMMON_PROVIDERS.has(domain) && count >= opts.burstThreshold)
      out.push({ domain, count, reason: 'domain_burst' });
  }
  return out.sort((a, b) => b.count - a.count);
}
