import { ipAllowed, isValidAllowlistEntry, normaliseIp, parseAllowlist } from './ip-allowlist';
import { quarterLabel } from './access-review.service';
import {
  assessContent,
  countLinks,
  DEFAULT_SPAM_LIMITS,
  findSignupClusters,
  type SpamSignals,
} from './spam.policy';

describe('admin IP allowlist', () => {
  it('an empty list means no restriction', () => {
    expect(ipAllowed('203.0.113.9', '')).toBe(true);
    expect(ipAllowed(undefined, '  ')).toBe(true);
  });
  it('matches exact addresses, IPv4-mapped IPv6 and CIDR ranges', () => {
    const list = '197.232.0.0/16, 203.0.113.9 ,2001:db8::1';
    expect(ipAllowed('197.232.14.2', list)).toBe(true);
    expect(ipAllowed('::ffff:197.232.14.2', list)).toBe(true);
    expect(ipAllowed('203.0.113.9', list)).toBe(true);
    expect(ipAllowed('2001:db8::1', list)).toBe(true);
    expect(ipAllowed('197.233.0.1', list)).toBe(false);
    expect(ipAllowed('203.0.113.10', list)).toBe(false);
    expect(ipAllowed(undefined, list)).toBe(false);
  });
  it('a non-empty list that holds only malformed entries refuses everyone', () => {
    expect(ipAllowed('10.0.0.1', 'not-an-ip, 10.0.0.0/99')).toBe(false);
  });
  it('/0 allows every IPv4 address and /32 only one', () => {
    expect(ipAllowed('8.8.8.8', '0.0.0.0/0')).toBe(true);
    expect(ipAllowed('8.8.8.8', '8.8.8.8/32')).toBe(true);
    expect(ipAllowed('8.8.8.9', '8.8.8.8/32')).toBe(false);
  });
  it('validates entries and normalises addresses', () => {
    expect(isValidAllowlistEntry('10.0.0.0/8')).toBe(true);
    expect(isValidAllowlistEntry('10.0.0.0/33')).toBe(false);
    expect(isValidAllowlistEntry('::1')).toBe(true);
    expect(isValidAllowlistEntry('1.2.3.4/5/6')).toBe(false);
    expect(parseAllowlist('a, b;c\nd')).toEqual(['a', 'b', 'c', 'd']);
    expect(normaliseIp('::FFFF:1.2.3.4')).toBe('1.2.3.4');
  });
});

describe('spam heuristics', () => {
  const calm: SpamSignals = {
    body: 'Casting call for a short film in Nairobi this weekend.',
    accountAgeHours: 500,
    recent10Min: 0,
    recentHour: 1,
    duplicatesDay: 0,
  };
  it('lets ordinary posts through', () => {
    expect(assessContent(calm).action).toBe('ALLOW');
  });
  it('counts links', () => {
    expect(countLinks('see https://a.co and www.b.co/x but not example')).toBe(2);
  });
  it('blocks bursts, repeated text and link floods from new accounts', () => {
    expect(assessContent({ ...calm, recent10Min: DEFAULT_SPAM_LIMITS.burst10Min - 1 }).action).toBe(
      'BLOCK',
    );
    expect(assessContent({ ...calm, recentHour: DEFAULT_SPAM_LIMITS.burstHour - 1 }).action).toBe(
      'BLOCK',
    );
    expect(assessContent({ ...calm, duplicatesDay: 2 })).toMatchObject({
      action: 'BLOCK',
      reasons: ['repeated_text'],
    });
    const links = 'https://a.co https://b.co https://c.co';
    expect(assessContent({ ...calm, body: links, accountAgeHours: 2 }).action).toBe('BLOCK');
    expect(assessContent({ ...calm, body: links, accountAgeHours: 900 }).action).toBe('ALLOW');
  });
  it('flags, without blocking, softer signals', () => {
    expect(
      assessContent({ ...calm, body: 'https://a.co https://b.co', accountAgeHours: 3 }).action,
    ).toBe('FLAG');
    expect(assessContent({ ...calm, body: 'a'.repeat(30) }).action).toBe('FLAG');
    expect(assessContent({ ...calm, body: 'BUY NOW '.repeat(8) }).action).toBe('FLAG');
    expect(assessContent({ ...calm, duplicatesDay: 1, body: 'win big https://x.co' }).action).toBe(
      'FLAG',
    );
  });
});

describe('sign-up cluster detection', () => {
  const opts = { burstThreshold: 3, disposable: ['mailinator.com'] };
  it('reports disposable domains and bursts from one small domain, never common providers', () => {
    const clusters = findSignupClusters(
      [
        'a@mailinator.com',
        'b@acme.co.ke',
        'c@acme.co.ke',
        'd@acme.co.ke',
        'e@gmail.com',
        'f@gmail.com',
        'g@gmail.com',
        'h@gmail.com',
        null,
        'x@other.com',
      ],
      opts,
    );
    expect(clusters).toEqual([
      { domain: 'acme.co.ke', count: 3, reason: 'domain_burst' },
      { domain: 'mailinator.com', count: 1, reason: 'disposable_domain' },
    ]);
  });
});

describe('access review period', () => {
  it('labels the quarter in UTC', () => {
    expect(quarterLabel(new Date('2026-12-03T10:00:00Z'))).toBe('2026-Q4');
    expect(quarterLabel(new Date('2027-01-01T00:00:00Z'))).toBe('2027-Q1');
    expect(quarterLabel(new Date('2026-06-30T23:59:59Z'))).toBe('2026-Q2');
  });
});
