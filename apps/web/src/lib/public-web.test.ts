import { describe, expect, it } from 'vitest';
import { analyticsAllowed, consentCookie, parseConsent } from './consent';
import { buildRss, xmlEscape } from './rss';
import { clip, jsonLd, pageMetadata } from './seo';
import { androidFingerprints, appleTeamId } from './site';
import { safeNext } from './member/next';

describe('consent', () => {
  it('allows analytics only after an explicit accept', () => {
    expect(analyticsAllowed(null)).toBe(false);
    expect(analyticsAllowed('essential')).toBe(false);
    expect(analyticsAllowed('analytics')).toBe(true);
  });

  it('round-trips the cookie and ignores junk values', () => {
    expect(parseConsent(consentCookie('analytics'))).toBe('analytics');
    expect(parseConsent('a=b; atarah_consent=essential; c=d')).toBe('essential');
    expect(parseConsent('atarah_consent=yes')).toBeNull();
    expect(parseConsent(undefined)).toBeNull();
  });
});

describe('seo helpers', () => {
  it('escapes < in JSON-LD so content cannot close the script tag', () => {
    expect(jsonLd({ a: '</script><b>' })).not.toContain('</script>');
  });

  it('clips at a word boundary', () => {
    expect(clip('one two three four', 10)).toBe('one two…');
    expect(clip('short')).toBe('short');
  });

  it('builds canonical and Open Graph metadata, noindex when asked', () => {
    const m = pageMetadata({ title: 'T', description: 'D', path: '/x', noindex: true });
    expect(m.alternates?.canonical).toMatch(/\/x$/);
    expect(m.robots).toEqual({ index: false, follow: false });
    expect(m.openGraph).toMatchObject({ title: 'T', type: 'website' });
  });
});

describe('rss', () => {
  it('escapes XML and lists items', () => {
    expect(xmlEscape('a & <b> "c"')).toBe('a &amp; &lt;b&gt; &quot;c&quot;');
    const xml = buildRss(
      { title: 'T', link: 'https://x/a', self: 'https://x/rss.xml', description: 'D' },
      [
        {
          title: 'A & B',
          link: 'https://x/a',
          guid: 'https://x/a',
          description: 'd',
          pubDate: new Date('2026-01-02T03:04:05Z'),
          categories: ['music'],
          author: 'N',
        },
      ],
    );
    expect(xml).toContain('<title>A &amp; B</title>');
    expect(xml).toContain('<category>music</category>');
    expect(xml).toContain('Fri, 02 Jan 2026 03:04:05 GMT');
  });
});

describe('deep link configuration', () => {
  const fp = Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, '0').toUpperCase()).join(':');
  it('accepts only well-formed SHA-256 fingerprints', () => {
    expect(androidFingerprints({ ATARAH_ANDROID_SHA256_FINGERPRINTS: `${fp}, nonsense` })).toEqual([fp]);
    expect(androidFingerprints({})).toEqual([]);
  });
  it('accepts only a 10-character Apple team id', () => {
    expect(appleTeamId({ ATARAH_APPLE_TEAM_ID: 'ABCDE12345' })).toBe('ABCDE12345');
    expect(appleTeamId({ ATARAH_APPLE_TEAM_ID: 'short' })).toBeNull();
    expect(appleTeamId({})).toBeNull();
  });
});

describe('safeNext', () => {
  it('keeps same-site paths and rejects everything else', () => {
    expect(safeNext('/account/saved')).toBe('/account/saved');
    expect(safeNext('//evil.example')).toBe('/account');
    expect(safeNext('https://evil.example')).toBe('/account');
    expect(safeNext(undefined)).toBe('/account');
  });
});
