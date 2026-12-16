/**
 * Pure helpers for the AI console (P3-M1): types, labels and form validation. No server imports.
 * The console shows settings and aggregates only. It never receives a member's prompt or AI output.
 */

export const AI_PERMISSION = 'ai.configure';

export interface AiFlag {
  key: string;
  description: string;
  enabled: boolean;
  capabilities: string[];
}

export interface AiLimits {
  userPerMinute: number;
  globalPerMinute: number;
  monthlyCapFree: number;
  monthlyCapPro: number;
  debugRetention: boolean;
  debugRetentionEffective: boolean;
}

export interface AiProviderInfo {
  active: 'anthropic' | 'fake' | 'none' | string;
  model: string;
  keyConfigured: boolean;
  reference: string;
  testMode: boolean;
}

export interface AiSettings {
  provider: AiProviderInfo;
  flags: AiFlag[];
  limits: AiLimits;
}

export interface AiCapabilityUsage {
  capability: string;
  total: number;
  ok: number;
  blocked: number;
  failed: number;
  limited: number;
  inputTokens: number;
  outputTokens: number;
  avgLatencyMs: number;
}

export interface AiUsage {
  from: string;
  to: string;
  total: number;
  uniqueMembers: number;
  testModeCalls: number;
  byCapability: AiCapabilityUsage[];
  byOutcome: Record<string, number>;
  byDay: Array<{ date: string; count: number }>;
}

export const CAPABILITY_LABEL: Record<string, string> = {
  ai_bio: 'Improve my bio',
  ai_onboarding_bio: 'Onboarding bio',
  ai_project_description: 'Project description',
  opp_ai: 'Opportunity summary',
  learn_next: 'What to learn next',
};
export const capabilityLabel = (id: string): string => CAPABILITY_LABEL[id] ?? id;

export const OUTCOME_LABEL: Record<string, string> = {
  OK: 'Answered',
  REFUSED: 'Declined by the model',
  MODERATED_INPUT: 'Input blocked',
  MODERATED_OUTPUT: 'Output blocked',
  INVALID_OUTPUT: 'Invalid output',
  PROVIDER_ERROR: 'Provider error',
  RATE_LIMITED: 'Rate limited',
  CAP_REACHED: 'Monthly cap reached',
  DISABLED: 'Switched off',
};
export const outcomeLabel = (o: string): string => OUTCOME_LABEL[o] ?? o;

export function providerSummary(p: AiProviderInfo): string {
  if (p.active === 'none') {
    return p.keyConfigured
      ? 'No provider is active.'
      : 'No provider key is configured, so AI is unavailable. Add the key to the secret store.';
  }
  if (p.testMode)
    return 'Test mode: the built-in fake provider answers. Members see "AI preview (test mode)".';
  return `Live: ${p.active} (${p.model}).`;
}

export interface LimitsForm {
  userPerMinute: string;
  globalPerMinute: string;
  monthlyCapFree: string;
  monthlyCapPro: string;
  debugRetention: boolean;
}

export const limitsToForm = (l: AiLimits): LimitsForm => ({
  userPerMinute: String(l.userPerMinute),
  globalPerMinute: String(l.globalPerMinute),
  monthlyCapFree: String(l.monthlyCapFree),
  monthlyCapPro: String(l.monthlyCapPro),
  debugRetention: l.debugRetention,
});

const RANGES = {
  userPerMinute: { label: 'Requests per member per minute', min: 1, max: 120 },
  globalPerMinute: { label: 'Requests per minute, whole platform', min: 1, max: 10_000 },
  monthlyCapFree: { label: 'Monthly cap, Free', min: 0, max: 100_000 },
  monthlyCapPro: { label: 'Monthly cap, Pro', min: 0, max: 100_000 },
} as const;

export const LIMIT_FIELDS = (Object.keys(RANGES) as Array<keyof typeof RANGES>).map((key) => ({
  key,
  ...RANGES[key],
}));

export type LimitsPayload = Pick<
  AiLimits,
  'userPerMinute' | 'globalPerMinute' | 'monthlyCapFree' | 'monthlyCapPro' | 'debugRetention'
>;

/** Validates the form the way the API will, so mistakes are caught before a re-authentication prompt. */
export function parseLimits(
  f: LimitsForm,
): { ok: true; value: LimitsPayload } | { ok: false; error: string } {
  const out: Partial<LimitsPayload> = { debugRetention: f.debugRetention };
  for (const { key, label, min, max } of LIMIT_FIELDS) {
    const raw = f[key].trim();
    if (!/^\d+$/.test(raw)) return { ok: false, error: `${label} must be a whole number.` };
    const n = Number(raw);
    if (n < min || n > max) {
      return { ok: false, error: `${label} must be between ${min} and ${max}.` };
    }
    out[key] = n;
  }
  return { ok: true, value: out as LimitsPayload };
}

export function aiMessage(status: number | undefined, fallback: string): string {
  if (status === 403) return 'You do not have permission to change AI settings.';
  if (status === 404) return 'That AI switch does not exist.';
  if (status === 429) return 'Too many changes. Wait a minute and try again.';
  return fallback;
}

export const percent = (part: number, whole: number): string =>
  whole <= 0 ? '0%' : `${Math.round((part / whole) * 100)}%`;
