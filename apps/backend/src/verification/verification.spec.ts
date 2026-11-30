import {
  addMonths,
  addWorkingDays,
  canDo,
  evaluateRequirements,
  hashToken,
  isHttpsUrl,
  maskEmail,
  newReferenceToken,
  nextStatus,
  TRANSITIONS,
  watermarkText,
} from './verification.rules';

describe('verification rules', () => {
  it('moves a case only along the allowed transitions', () => {
    expect(canDo('SUBMIT', 'NOT_SUBMITTED')).toBe(true);
    expect(canDo('SUBMIT', 'UNDER_REVIEW')).toBe(false);
    expect(canDo('CLAIM', 'SUBMITTED')).toBe(true);
    expect(canDo('APPROVE', 'SUBMITTED')).toBe(false); // must be claimed first
    expect(canDo('APPROVE', 'UNDER_REVIEW')).toBe(true);
    expect(canDo('REJECT', 'VERIFIED')).toBe(false);
    expect(canDo('REVOKE', 'VERIFIED')).toBe(true);
    expect(canDo('REVOKE', 'REJECTED')).toBe(false);
    expect(canDo('EXPIRE', 'VERIFIED')).toBe(true);
    expect(nextStatus('APPROVE')).toBe('VERIFIED');
    expect(nextStatus('RELEASE')).toBe('SUBMITTED');
  });

  it('leaves no way out of a rejected, expired or revoked case', () => {
    for (const status of ['REJECTED', 'EXPIRED', 'REVOKED'] as const) {
      for (const a of Object.keys(TRANSITIONS) as Array<keyof typeof TRANSITIONS>) {
        expect(canDo(a, status)).toBe(false);
      }
    }
  });

  it('marks a requirement met only with enough evidence of the types it accepts', () => {
    const reqs = [
      {
        key: 'ID',
        label: 'ID',
        description: '',
        evidenceTypes: ['GOVERNMENT_ID' as const],
        minCount: 1,
      },
      {
        key: 'PROJECTS',
        label: 'P',
        description: '',
        evidenceTypes: ['PORTFOLIO_PROJECT' as const],
        minCount: 3,
      },
    ];
    const some = evaluateRequirements(reqs, [
      'GOVERNMENT_ID',
      'PORTFOLIO_PROJECT',
      'PORTFOLIO_PROJECT',
    ]);
    expect(some.map((r) => r.met)).toEqual([true, false]);
    expect(some[1]!.count).toBe(2);
    const all = evaluateRequirements(reqs, [
      'GOVERNMENT_ID',
      ...Array(4).fill('PORTFOLIO_PROJECT' as const),
    ]);
    expect(all.every((r) => r.met)).toBe(true);
    expect(all[1]!.count).toBe(3);
  });

  it('adds working days over weekends', () => {
    // Friday 20 Nov 2026 + 5 working days is Friday 27 Nov.
    expect(addWorkingDays(new Date('2026-11-20T10:00:00Z'), 5).toISOString()).toBe(
      '2026-11-27T10:00:00.000Z',
    );
    // Wednesday + 3 lands on the following Monday.
    expect(addWorkingDays(new Date('2026-11-18T09:00:00Z'), 3).toISOString()).toBe(
      '2026-11-23T09:00:00.000Z',
    );
    expect(addWorkingDays(new Date('2026-11-18T09:00:00Z'), 0).toISOString()).toBe(
      '2026-11-18T09:00:00.000Z',
    );
  });

  it('adds months without overflowing the month end', () => {
    expect(addMonths(new Date('2026-01-31T00:00:00Z'), 1).toISOString().slice(0, 10)).toBe(
      '2026-02-28',
    );
    expect(addMonths(new Date('2026-11-19T00:00:00Z'), 12).toISOString().slice(0, 10)).toBe(
      '2027-11-19',
    );
  });

  it('issues reference tokens whose hash verifies and is not the token', () => {
    const a = newReferenceToken();
    const b = newReferenceToken();
    expect(a.token).not.toBe(b.token);
    expect(a.hash).toBe(hashToken(a.token));
    expect(a.hash).not.toContain(a.token);
    expect(a.token.length).toBeGreaterThanOrEqual(43);
  });

  it('masks emails and stamps the reviewer id on evidence', () => {
    expect(maskEmail('amina@example.com')).toBe('am***@example.com');
    expect(maskEmail('a@example.com')).toBe('a*@example.com');
    const text = watermarkText(
      '11111111-2222-3333-4444-555555555555',
      'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
      new Date('2026-11-19T08:30:00Z'),
    );
    expect(text).toContain('11111111');
    expect(text).toContain('aaaaaaaa');
    expect(text).toContain('2026-11-19 08:30 UTC');
  });

  it('accepts only plain https links', () => {
    expect(isHttpsUrl('https://example.com/work')).toBe(true);
    expect(isHttpsUrl('http://example.com')).toBe(false);
    expect(isHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(isHttpsUrl('https://user:pw@example.com')).toBe(false);
  });
});
