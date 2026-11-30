/**
 * Pure helpers for the Finance screens (P2-M8): date ranges, labels, the ledger integrity banner and the
 * reconciliation report. No server imports. Amounts are minor units; use `formatMoney` from payments.ts to show them.
 */

export const MAX_RANGE_DAYS = 366;
export const FAILED_KINDS = ['FAILED', 'CANCELLED', 'STUCK'] as const;
export type FailedKind = (typeof FAILED_KINDS)[number];

export const KIND_LABEL: Record<string, string> = {
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
  STUCK: 'Stuck (no answer from the provider)',
};
export const kindLabel = (k: string): string => KIND_LABEL[k] ?? k;

export const FINANCE_PERMISSIONS = {
  view: 'finance.view',
  export: 'finance.export',
  reconcile: 'finance.reconcile',
} as const;

export const EXPORT_FILES = ['payouts', 'ledger', 'payments'] as const;
export type ExportFile = (typeof EXPORT_FILES)[number];

export const EXPORT_INFO: Record<ExportFile, { label: string; filename: string; about: string }> = {
  payouts: {
    label: 'Mentor payouts',
    filename: 'mentor-payouts.csv',
    about: 'What each mentor is owed: gross, refunds, platform fee and net.',
  },
  ledger: {
    label: 'Ledger transactions',
    filename: 'ledger.csv',
    about: 'Every ledger row in the period, for the accountants.',
  },
  payments: {
    label: 'Payments',
    filename: 'payments.csv',
    about: 'Payment records, metadata only: no card data and no raw provider messages.',
  },
};

export const isExportFile = (v: string | null | undefined): v is ExportFile =>
  EXPORT_FILES.includes(v as ExportFile);

// ---- date range ----------------------------------------------------------------------------------------------

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

const validDay = (v: string | undefined): v is string =>
  Boolean(v) && DATE_ONLY.test(v!) && !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime());

export interface FinanceRange {
  /** Calendar days (YYYY-MM-DD) the staff member typed; empty means "use the default". */
  from: string;
  to: string;
  problem: string | null;
}

/** Reads `from` / `to` from the page query. Bad or too wide input falls back to the default (last 30 days). */
export function parseFinanceRange(sp: { from?: string; to?: string }): FinanceRange {
  const from = validDay(sp.from) ? sp.from : '';
  const to = validDay(sp.to) ? sp.to : '';
  const typed = Boolean(sp.from || sp.to);
  if (!typed) return { from: '', to: '', problem: null };
  if ((sp.from && !from) || (sp.to && !to)) {
    return { from: '', to: '', problem: 'Use real dates for the range.' };
  }
  if (from && to) {
    const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS + 1;
    if (days < 1) return { from: '', to: '', problem: 'The end date is before the start date.' };
    if (days > MAX_RANGE_DAYS) {
      return { from: '', to: '', problem: `Choose at most ${MAX_RANGE_DAYS} days.` };
    }
  }
  return { from, to, problem: null };
}

/** `from` is the start of that Nairobi day; `to` is the start of the day after, because the API's end is exclusive. */
export function apiRange(r: Pick<FinanceRange, 'from' | 'to'>): { from?: string; to?: string } {
  const out: { from?: string; to?: string } = {};
  if (r.from) out.from = `${r.from}T00:00:00+03:00`;
  if (r.to) {
    const next = new Date(Date.parse(`${r.to}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
    out.to = `${next}T00:00:00+03:00`;
  }
  return out;
}

/** Query string for links that keep the chosen range (empty string when none). */
export function rangeSearch(r: Pick<FinanceRange, 'from' | 'to'>): string {
  const p = new URLSearchParams();
  if (r.from) p.set('from', r.from);
  if (r.to) p.set('to', r.to);
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** The CSV route for a file and range. */
export function exportHref(file: ExportFile, r: Pick<FinanceRange, 'from' | 'to'>): string {
  const p = new URLSearchParams({ file });
  if (r.from) p.set('from', r.from);
  if (r.to) p.set('to', r.to);
  return `/finance/export?${p.toString()}`;
}

/** `5 Nov 2026` from an ISO instant, in Nairobi time. */
export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-KE', { timeZone: 'Africa/Nairobi', dateStyle: 'medium' });

// ---- summary -------------------------------------------------------------------------------------------------

export interface Integrity {
  paymentsMinor: number;
  refundsMinor: number;
  ledgerGrossMinor: number;
  feeNetMismatches: number;
  reconciled: boolean;
}

export interface IntegrityBanner {
  ok: boolean;
  title: string;
  detail: string;
}

/** The plain-language answer to "does the ledger add up to the payments?". */
export function integrityBanner(i: Integrity, money: (minor: number) => string): IntegrityBanner {
  if (i.reconciled) {
    return {
      ok: true,
      title: 'Ledger reconciles',
      detail: `Payments less refunds (${money(i.paymentsMinor - i.refundsMinor)}) equal the ledger gross, and every ledger row splits into fee and net.`,
    };
  }
  const parts: string[] = [];
  const gap = i.paymentsMinor - i.refundsMinor - i.ledgerGrossMinor;
  if (gap !== 0) {
    parts.push(
      `Payments less refunds are ${money(i.paymentsMinor - i.refundsMinor)} but the ledger gross is ${money(i.ledgerGrossMinor)} (difference ${money(gap)}).`,
    );
  }
  if (i.feeNetMismatches > 0) {
    parts.push(
      `${i.feeNetMismatches} ledger row${i.feeNetMismatches === 1 ? '' : 's'} where fee plus net differs from gross.`,
    );
  }
  return {
    ok: false,
    title: 'Ledger does NOT reconcile',
    detail: parts.join(' ') || 'The totals do not agree. Ask engineering to check the ledger.',
  };
}

export interface PurposeTotals {
  purpose: string;
  payments: number;
  grossMinor: number;
  refundedMinor: number;
  platformFeeMinor: number;
  netMinor: number;
}

/** Totals across every purpose, for the "All payments" tile. */
export function sumPurposes(rows: readonly PurposeTotals[]): Omit<PurposeTotals, 'purpose'> {
  return rows.reduce(
    (a, r) => ({
      payments: a.payments + r.payments,
      grossMinor: a.grossMinor + r.grossMinor,
      refundedMinor: a.refundedMinor + r.refundedMinor,
      platformFeeMinor: a.platformFeeMinor + r.platformFeeMinor,
      netMinor: a.netMinor + r.netMinor,
    }),
    { payments: 0, grossMinor: 0, refundedMinor: 0, platformFeeMinor: 0, netMinor: 0 },
  );
}

/** Status counts as sorted rows (largest first), skipping zeros. */
export function statusRows(byStatus: Record<string, number>): { status: string; count: number }[] {
  return Object.entries(byStatus)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count || a.status.localeCompare(b.status));
}

/** What a failed finance call means for staff. */
export function financeMessage(status: number | undefined, message: string): string {
  if (status === 403) return 'You do not have permission for this part of Finance.';
  if (status === 429) return 'Too many requests. Wait a minute and try again.';
  return message;
}

// ---- reconciliation ------------------------------------------------------------------------------------------

export const OUTCOME_LABEL: Record<string, string> = {
  MATCHED: 'Matched',
  MISMATCHED: 'Does not match',
  UNMATCHED: 'No payment found',
};

export interface ReconcileLine {
  line: number;
  outcome: string;
  [k: string]: unknown;
}

/** Lines grouped by outcome, in statement order. */
export function groupLines<T extends { outcome: string }>(
  lines: readonly T[],
): { matched: T[]; mismatched: T[]; unmatched: T[] } {
  return {
    matched: lines.filter((l) => l.outcome === 'MATCHED'),
    mismatched: lines.filter((l) => l.outcome === 'MISMATCHED'),
    unmatched: lines.filter((l) => l.outcome === 'UNMATCHED'),
  };
}

/** The statement is small enough to send: the API takes at most 1 MB of text. */
export const MAX_STATEMENT_BYTES = 1_000_000;

export function statementProblem(file: { name: string; size: number } | null): string | null {
  if (!file) return 'Choose the provider statement (a CSV file).';
  if (file.size === 0) return 'That file is empty.';
  if (file.size > MAX_STATEMENT_BYTES) return 'That file is larger than 1 MB. Split it by month.';
  if (!/\.(csv|txt)$/i.test(file.name)) return 'Choose a CSV file.';
  return null;
}

export const clampTolerance = (v: string): number => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(5, Math.max(0, n)) : 1;
};

// ---- verification service level ------------------------------------------------------------------------------

export interface SlaRow {
  subjectType: string;
  open: number;
  overdue: number;
  ageUnder24h: number;
  age1to3d: number;
  ageOver3d: number;
  approved30d: number;
  rejected30d: number;
  decided7d: number;
  medianHoursToDecision30d?: number | null;
}

/** `5 h`, `1 d 4 h`, or a dash when nothing was decided. */
export function medianLabel(hours: number | null | undefined): string {
  if (hours === null || hours === undefined) return '—';
  const rounded = Math.round(hours);
  if (rounded < 1) return 'under 1 h';
  if (rounded < 24) return `${rounded} h`;
  const d = Math.floor(rounded / 24);
  const h = rounded % 24;
  return h === 0 ? `${d} d` : `${d} d ${h} h`;
}

/** Column totals for the SLA table. */
export function slaTotals(rows: readonly SlaRow[]) {
  return rows.reduce(
    (a, r) => ({
      open: a.open + r.open,
      overdue: a.overdue + r.overdue,
      ageUnder24h: a.ageUnder24h + r.ageUnder24h,
      age1to3d: a.age1to3d + r.age1to3d,
      ageOver3d: a.ageOver3d + r.ageOver3d,
      approved30d: a.approved30d + r.approved30d,
      rejected30d: a.rejected30d + r.rejected30d,
      decided7d: a.decided7d + r.decided7d,
    }),
    {
      open: 0,
      overdue: 0,
      ageUnder24h: 0,
      age1to3d: 0,
      ageOver3d: 0,
      approved30d: 0,
      rejected30d: 0,
      decided7d: 0,
    },
  );
}
