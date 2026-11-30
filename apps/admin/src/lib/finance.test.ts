import { describe, expect, it } from 'vitest';
import {
  apiRange,
  clampTolerance,
  exportHref,
  financeMessage,
  groupLines,
  integrityBanner,
  isExportFile,
  kindLabel,
  medianLabel,
  parseFinanceRange,
  rangeSearch,
  slaTotals,
  statementProblem,
  statusRows,
  sumPurposes,
} from './finance';

const money = (m: number) => `KES ${m / 100}`;

describe('parseFinanceRange', () => {
  it('uses the default when nothing is typed', () => {
    expect(parseFinanceRange({})).toEqual({ from: '', to: '', problem: null });
  });
  it('accepts a valid range', () => {
    expect(parseFinanceRange({ from: '2026-11-01', to: '2026-11-30' })).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
      problem: null,
    });
  });
  it('rejects bad dates, reversed ranges and ranges over 366 days', () => {
    expect(parseFinanceRange({ from: 'nope' }).problem).toMatch(/real dates/);
    expect(parseFinanceRange({ from: '2026-11-30', to: '2026-11-01' }).problem).toMatch(/before/);
    expect(parseFinanceRange({ from: '2025-01-01', to: '2026-11-01' }).problem).toMatch(/366/);
    expect(parseFinanceRange({ from: '2026-11-01' }).problem).toBeNull();
  });
});

describe('apiRange and links', () => {
  it('starts at the Nairobi day and ends at the start of the next one', () => {
    expect(apiRange({ from: '2026-11-01', to: '2026-11-30' })).toEqual({
      from: '2026-11-01T00:00:00+03:00',
      to: '2026-12-01T00:00:00+03:00',
    });
    expect(apiRange({ from: '', to: '' })).toEqual({});
  });
  it('keeps the range in links', () => {
    expect(rangeSearch({ from: '2026-11-01', to: '' })).toBe('?from=2026-11-01');
    expect(rangeSearch({ from: '', to: '' })).toBe('');
    expect(exportHref('ledger', { from: '2026-11-01', to: '2026-11-02' })).toBe(
      '/finance/export?file=ledger&from=2026-11-01&to=2026-11-02',
    );
  });
  it('knows the three exports', () => {
    expect(isExportFile('payments')).toBe(true);
    expect(isExportFile('users')).toBe(false);
    expect(isExportFile(null)).toBe(false);
  });
});

describe('integrityBanner', () => {
  const base = {
    paymentsMinor: 100_000,
    refundsMinor: 10_000,
    ledgerGrossMinor: 90_000,
    feeNetMismatches: 0,
    reconciled: true,
  };
  it('says the ledger reconciles', () => {
    const b = integrityBanner(base, money);
    expect(b.ok).toBe(true);
    expect(b.title).toBe('Ledger reconciles');
  });
  it('says plainly when it does NOT reconcile, with the gap and the bad rows', () => {
    const b = integrityBanner(
      { ...base, ledgerGrossMinor: 80_000, feeNetMismatches: 2, reconciled: false },
      money,
    );
    expect(b.ok).toBe(false);
    expect(b.title).toBe('Ledger does NOT reconcile');
    expect(b.detail).toMatch(/difference KES 100/);
    expect(b.detail).toMatch(/2 ledger rows/);
  });
});

describe('summary helpers', () => {
  it('sums purposes and sorts statuses', () => {
    const rows = [
      {
        purpose: 'MEMBERSHIP',
        payments: 2,
        grossMinor: 100,
        refundedMinor: 10,
        platformFeeMinor: 5,
        netMinor: 85,
      },
      {
        purpose: 'MENTORSHIP',
        payments: 1,
        grossMinor: 50,
        refundedMinor: 0,
        platformFeeMinor: 5,
        netMinor: 45,
      },
    ];
    expect(sumPurposes(rows)).toEqual({
      payments: 3,
      grossMinor: 150,
      refundedMinor: 10,
      platformFeeMinor: 10,
      netMinor: 130,
    });
    expect(statusRows({ FAILED: 1, SUCCEEDED: 5, PENDING: 0 })).toEqual([
      { status: 'SUCCEEDED', count: 5 },
      { status: 'FAILED', count: 1 },
    ]);
  });
  it('labels kinds and messages', () => {
    expect(kindLabel('STUCK')).toMatch(/Stuck/);
    expect(kindLabel('X')).toBe('X');
    expect(financeMessage(403, 'x')).toMatch(/permission/);
    expect(financeMessage(500, 'boom')).toBe('boom');
  });
});

describe('reconciliation helpers', () => {
  it('groups lines by outcome', () => {
    const g = groupLines([
      { outcome: 'MATCHED' },
      { outcome: 'MISMATCHED' },
      { outcome: 'UNMATCHED' },
      { outcome: 'MISMATCHED' },
    ]);
    expect([g.matched.length, g.mismatched.length, g.unmatched.length]).toEqual([1, 2, 1]);
  });
  it('checks the statement file before sending', () => {
    expect(statementProblem(null)).toMatch(/Choose/);
    expect(statementProblem({ name: 'a.csv', size: 0 })).toMatch(/empty/);
    expect(statementProblem({ name: 'a.csv', size: 2_000_000 })).toMatch(/1 MB/);
    expect(statementProblem({ name: 'a.pdf', size: 10 })).toMatch(/CSV/);
    expect(statementProblem({ name: 'a.csv', size: 10 })).toBeNull();
  });
  it('keeps the tolerance between 0 and 5', () => {
    expect(clampTolerance('9')).toBe(5);
    expect(clampTolerance('-2')).toBe(0);
    expect(clampTolerance('x')).toBe(1);
    expect(clampTolerance('3')).toBe(3);
  });
});

describe('SLA helpers', () => {
  it('formats the median', () => {
    expect(medianLabel(null)).toBe('—');
    expect(medianLabel(0.2)).toBe('under 1 h');
    expect(medianLabel(5.4)).toBe('5 h');
    expect(medianLabel(52)).toBe('2 d 4 h');
    expect(medianLabel(48)).toBe('2 d');
  });
  it('totals the columns', () => {
    const row = {
      subjectType: 'SKILL',
      open: 2,
      overdue: 1,
      ageUnder24h: 1,
      age1to3d: 1,
      ageOver3d: 0,
      approved30d: 4,
      rejected30d: 1,
      decided7d: 2,
    };
    const t = slaTotals([row, { ...row, subjectType: 'MENTOR' }]);
    expect(t.open).toBe(4);
    expect(t.approved30d).toBe(8);
    expect(t.decided7d).toBe(4);
  });
});
