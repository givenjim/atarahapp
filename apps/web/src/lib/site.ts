/** Public configuration for the marketing site. Only `NEXT_PUBLIC_` values reach the browser. */

/** Read by name at run time (not inlined at build), so one build serves any environment. */
const runtimeEnv = (name: string): string | undefined => process.env[name];

export const siteUrl = (): string => runtimeEnv('NEXT_PUBLIC_SITE_URL') ?? 'https://atarah.app';

export interface StoreLinks {
  enabled: boolean;
  playStore?: string;
  appStore?: string;
}

/**
 * App store links stay behind a flag until the apps are published. With the flag off (the default) the
 * page says the apps are coming soon and links nowhere, so there is never a dead button.
 */
export function storeLinks(env: Record<string, string | undefined> = process.env): StoreLinks {
  const enabled = env.NEXT_PUBLIC_STORE_LINKS_ENABLED === 'true';
  const playStore = env.NEXT_PUBLIC_PLAY_STORE_URL || undefined;
  const appStore = env.NEXT_PUBLIC_APP_STORE_URL || undefined;
  return { enabled: enabled && Boolean(playStore || appStore), playStore, appStore };
}

export const apiBaseUrl = (): string => process.env.ATARAH_API_BASE_URL ?? 'http://localhost:3000';

// ---- deep links (P3-M4) ---------------------------------------------------------------------------------------

export const ANDROID_PACKAGE = 'app.atarah.mobile';
export const IOS_BUNDLE_ID = 'app.atarah.mobile';

/** SHA-256 signing-certificate fingerprints for Android App Links (owner supplies them; see DEC-233). */
export function androidFingerprints(env: Record<string, string | undefined> = process.env): string[] {
  return (env.ATARAH_ANDROID_SHA256_FINGERPRINTS ?? '')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));
}

/** Apple Developer Team ID for Universal Links; `null` until the owner supplies it. */
export const appleTeamId = (env: Record<string, string | undefined> = process.env): string | null =>
  /^[A-Z0-9]{10}$/.test(env.ATARAH_APPLE_TEAM_ID ?? '') ? env.ATARAH_APPLE_TEAM_ID! : null;

/** Optional analytics script, loaded only after the visitor consents. Unset = no analytics at all. */
export const analyticsSrc = (): string | undefined => runtimeEnv('NEXT_PUBLIC_ANALYTICS_SRC') || undefined;
