import { FLAG_REGISTRY } from './flags.registry';

/**
 * Launch feature-flag set (P3-M8, DEC-273). Everything in scope is ON at launch EXCEPT capabilities that need a
 * credential the owner has not supplied: those stay OFF until the credential exists in the environment that runs
 * `pnpm --filter @atarah/backend db:seed:launch-flags`. New flags added to the registry are ON by default, so a
 * capability cannot be forgotten at launch; to hold one back, add it to `CREDENTIAL_GATES` or `HELD_BACK`.
 */
export const CREDENTIAL_GATES: Readonly<Record<string, readonly string[]>> = {
  'google-sign-in': ['ATARAH_GOOGLE_OAUTH_CLIENT_ID', 'ATARAH_GOOGLE_OAUTH_CLIENT_SECRET'],
  'card-payments': ['ATARAH_CARD_PROVIDER_API_KEY'],
  'payments-mpesa': [
    'ATARAH_MPESA_CONSUMER_KEY',
    'ATARAH_MPESA_CONSUMER_SECRET',
    'ATARAH_MPESA_SHORTCODE',
    'ATARAH_MPESA_PASSKEY',
  ],
  'push-notifications': ['ATARAH_FCM_SERVICE_ACCOUNT_JSON'],
  'ai-assist': ['ATARAH_AI_API_KEY'],
  'ai-bio': ['ATARAH_AI_API_KEY'],
  'ai-project-description': ['ATARAH_AI_API_KEY'],
  'ai-opportunity-summary': ['ATARAH_AI_API_KEY'],
  'ai-learning-recommendations': ['ATARAH_AI_API_KEY'],
  // Store links must not show until the apps are actually published (owner action).
  'app-store-links': ['ATARAH_STORE_LISTINGS_LIVE'],
};

/** Flags that stay off at launch regardless of credentials (none today; add with a reason). */
export const HELD_BACK: readonly string[] = [];

export interface LaunchFlagDecision {
  key: string;
  enabled: boolean;
  reason: string;
}

export function decideLaunchFlags(
  env: Readonly<Record<string, string | undefined>>,
  keys: readonly string[] = FLAG_REGISTRY.map((f) => f.key),
): LaunchFlagDecision[] {
  return keys.map((key) => {
    if (HELD_BACK.includes(key)) return { key, enabled: false, reason: 'held back' };
    const needs = CREDENTIAL_GATES[key];
    if (!needs) return { key, enabled: true, reason: 'in scope' };
    const missing = needs.filter((n) => !(env[n] ?? '').trim());
    return missing.length
      ? { key, enabled: false, reason: `missing ${missing.join(', ')}` }
      : { key, enabled: true, reason: 'credentials present' };
  });
}
