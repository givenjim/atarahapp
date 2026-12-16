import { FLAG_REGISTRY } from './flags.registry';
import { CREDENTIAL_GATES, decideLaunchFlags } from './launch-flags';

describe('launch flags', () => {
  const get = (env: Record<string, string>, key: string) =>
    decideLaunchFlags(env).find((d) => d.key === key)!;

  it('turns on in-scope flags that need no credential', () => {
    expect(get({}, 'community').enabled).toBe(true);
    expect(get({}, 'marketplace').enabled).toBe(true);
  });

  it('keeps Google sign-in and card payments off without credentials', () => {
    expect(get({}, 'google-sign-in')).toMatchObject({ enabled: false });
    expect(get({}, 'card-payments')).toMatchObject({ enabled: false });
  });

  it('turns them on only when every credential is present', () => {
    expect(get({ ATARAH_GOOGLE_OAUTH_CLIENT_ID: 'id' }, 'google-sign-in').enabled).toBe(false);
    const both = { ATARAH_GOOGLE_OAUTH_CLIENT_ID: 'id', ATARAH_GOOGLE_OAUTH_CLIENT_SECRET: 's' };
    expect(get(both, 'google-sign-in').enabled).toBe(true);
    expect(get({ ATARAH_CARD_PROVIDER_API_KEY: 'k' }, 'card-payments').enabled).toBe(true);
  });

  it('only gates flags that exist in the registry', () => {
    const keys = FLAG_REGISTRY.map((f) => f.key);
    for (const gated of Object.keys(CREDENTIAL_GATES)) expect(keys).toContain(gated);
  });
});
