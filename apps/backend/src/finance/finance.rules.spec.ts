import {
  csvCell,
  type LedgerPayment,
  parseCsv,
  parseMinor,
  parseStatement,
  parseStatementDay,
  reconcile,
} from './finance.rules';

describe('finance rules', () => {
  it('parses quoted CSV with commas, quotes and CRLF', () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n\r\n')).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
    ]);
  });

  it('parses amounts into minor units and refuses anything unclean', () => {
    expect(parseMinor('1,250.50')).toBe(125050);
    expect(parseMinor('KES 300')).toBe(30000);
    expect(parseMinor('300.5')).toBe(30050);
    expect(parseMinor('-20')).toBe(-2000);
    expect(parseMinor('12.345')).toBeNull();
    expect(parseMinor('abc')).toBeNull();
    expect(parseMinor('')).toBeNull();
  });

  it('reads statement days, converting offsets to the Nairobi day', () => {
    expect(parseStatementDay('2026-11-20')).toBe('2026-11-20');
    expect(parseStatementDay('2026-11-20 14:03:11')).toBe('2026-11-20');
    expect(parseStatementDay('20/11/2026')).toBe('2026-11-20');
    expect(parseStatementDay('2026-11-20T22:30:00Z')).toBe('2026-11-21');
    expect(parseStatementDay('2026-02-30')).toBeNull();
    expect(parseStatementDay('yesterday')).toBeNull();
  });

  it('rejects a statement with a missing column and reports unreadable lines', () => {
    expect(parseStatement('ref,when\nQ1,2026-11-20').rows).toEqual([]);
    const r = parseStatement(
      'Receipt No,Paid In,Completion Time\nQ1,300.00,2026-11-20\n,5,2026-11-20\nQ3,x,2026-11-20\nQ4,5,nope',
    );
    expect(r.rows).toHaveLength(1);
    expect(r.rejected.map((x) => x.line)).toEqual([3, 4, 5]);
  });

  const pay = (o: Partial<LedgerPayment> & { id: string }): LedgerPayment => ({
    providerReference: null,
    receiptNumber: null,
    amountMinor: 30000,
    status: 'SUCCEEDED',
    day: '2026-11-20',
    ...o,
  });

  it('matches, flags mismatches and unmatched lines, and lists payments the statement misses', () => {
    const { rows } = parseStatement(
      [
        'reference,amount,date',
        'QA1,300.00,2026-11-20',
        'QA2,250.00,2026-11-20',
        'QA3,300.00,2026-11-25',
        'QA4,300.00,2026-11-20',
        'QA1,300.00,2026-11-20',
        'QA5,300.00,2026-11-20',
      ].join('\n'),
    );
    const out = reconcile(rows, [
      pay({ id: 'p1', receiptNumber: 'qa1' }),
      pay({ id: 'p2', receiptNumber: 'QA2' }),
      pay({ id: 'p3', providerReference: 'QA3' }),
      pay({ id: 'p4', receiptNumber: 'QA4', status: 'FAILED' }),
      pay({ id: 'p6', receiptNumber: 'QA6' }),
    ]);
    expect(out.lines.map((l) => l.outcome)).toEqual([
      'MATCHED',
      'MISMATCHED',
      'MISMATCHED',
      'MISMATCHED',
      'MISMATCHED',
      'UNMATCHED',
    ]);
    expect(out.lines[1]!.issues[0]).toContain('Amount differs');
    expect(out.lines[2]!.issues[0]).toContain('Date differs');
    expect(out.lines[3]!.issues[0]).toContain('FAILED');
    expect(out.lines[4]!.issues[0]).toContain('more than once');
    expect(out.summary).toMatchObject({
      matched: 1,
      mismatched: 4,
      unmatched: 1,
      duplicates: 1,
      missingFromStatement: 1,
    });
    expect(out.missing.map((m) => m.id)).toEqual(['p6']);
  });

  it('tolerates one day by default and none when asked', () => {
    const rows = parseStatement('reference,amount,date\nQ1,300.00,2026-11-21').rows;
    const p = [pay({ id: 'p', receiptNumber: 'Q1' })];
    expect(reconcile(rows, p).lines[0]!.outcome).toBe('MATCHED');
    expect(reconcile(rows, p, 0).lines[0]!.outcome).toBe('MISMATCHED');
  });

  it('neutralises spreadsheet formulas in exported text but not in numbers', () => {
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell(-5)).toBe('-5');
    expect(csvCell(null)).toBe('');
  });
});
