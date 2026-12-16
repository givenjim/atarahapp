import {
  disciplineBars,
  normaliseWebsite,
  SMALL_COUNT_LABEL,
  suppress,
  validateOrgImport,
} from './economy.rules';

describe('small-count suppression', () => {
  it('hides 1 to 4 behind "Fewer than 5"', () => {
    for (const n of [1, 2, 3, 4]) {
      expect(suppress(n)).toEqual({ count: null, label: SMALL_COUNT_LABEL, suppressed: true });
    }
  });

  it('shows 0 and 5 or more as numbers', () => {
    expect(suppress(0)).toEqual({ count: 0, label: '0', suppressed: false });
    expect(suppress(5)).toEqual({ count: 5, label: '5', suppressed: false });
    expect(suppress(612)).toEqual({ count: 612, label: '612', suppressed: false });
  });
});

describe('discipline bars', () => {
  const row = (name: string, count: number) => ({ disciplineId: name, name, slug: name, count });

  it('scales to the largest visible discipline and gives suppressed rows no width or number', () => {
    const bars = disciplineBars([
      row('Film', 40),
      row('Music', 20),
      row('Poetry', 3),
      row('Dance', 0),
    ]);
    expect(bars.map((b) => b.name)).toEqual(['Film', 'Music', 'Poetry']);
    expect(bars[0]).toMatchObject({ share: 1, count: { count: 40 } });
    expect(bars[1]!.share).toBe(0.5);
    expect(bars[2]).toEqual({
      disciplineId: 'Poetry',
      name: 'Poetry',
      count: { count: null, label: 'Fewer than 5', suppressed: true },
      share: null,
    });
  });

  it('never scales against a suppressed count (that would reveal it)', () => {
    const bars = disciplineBars([row('A', 4), row('B', 3)]);
    expect(bars.every((b) => b.share === null && b.count.count === null)).toBe(true);
  });
});

describe('organisation websites', () => {
  it('accepts https and names the host without www', () => {
    expect(normaliseWebsite(' https://www.kenyaculture.go.ke/about ')).toEqual({
      url: 'https://www.kenyaculture.go.ke/about',
      domain: 'kenyaculture.go.ke',
    });
    expect(normaliseWebsite('')).toBeNull();
  });

  it('refuses http, credentials and junk', () => {
    expect(() => normaliseWebsite('http://x.example.org')).toThrow();
    expect(() => normaliseWebsite('https://user:pw@x.example.org')).toThrow();
    expect(() => normaliseWebsite('not a url')).toThrow();
  });
});

describe('organisation CSV validation', () => {
  it('reports problems by line and keeps only valid rows', () => {
    const report = validateOrgImport(
      [
        'name,type,county,website',
        'Nairobi Contemporary Art Institute,gallery,Nairobi,https://nairobi-art.example.org',
        'X,gallery,Nairobi,',
        'Fine Studio,spaceship,Nairobi,',
        'Web Studio,studio,Mombasa,http://insecure.example.org',
        'Nairobi Contemporary Art Institute,gallery,Nairobi,',
      ].join('\n'),
    );
    expect(report.totalCount).toBe(5);
    expect(report.rows.map((r) => r.line)).toEqual([2]);
    expect(report.issues.map((i) => [i.line, i.column])).toEqual([
      [3, 'name'],
      [4, 'type'],
      [5, 'website'],
      [6, 'name'],
    ]);
  });

  it('accepts human type spellings and requires name and type columns', () => {
    const ok = validateOrgImport('name,type\nSanaa Hub,training organisation');
    expect(ok.rows[0]!.type).toBe('TRAINING_ORGANISATION');
    const bad = validateOrgImport('title,kind\nA,B');
    expect(bad.issues[0]!.message).toMatch(/Missing columns: name, type/);
  });
});
