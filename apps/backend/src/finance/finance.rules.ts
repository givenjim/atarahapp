/**
 * Pure finance rules (P2-M8): CSV parsing for provider statements, money parsing and the reconciliation match. No
 * database access, so every rule is unit-testable. Reconciliation only REPORTS; nothing here changes a payment.
 */

export const MAX_STATEMENT_ROWS = 5000;
export const MAX_STATEMENT_BYTES = 1_000_000;

/** Parses RFC 4180 CSV (quoted cells, doubled quotes, CRLF or LF). Blank lines are skipped. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text; // strip a byte-order mark
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell);
      cell = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

/** Decimal amount ("1,250.50", "KES 300", "-20") to integer minor units, or null when it is not a clean amount. */
export function parseMinor(raw: string): number | null {
  const s = raw
    .trim()
    .replace(/^(KES|KSH|KSHS)\s*/i, '')
    .replace(/,/g, '');
  const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const minor = Number(m[2]) * 100 + Number((m[3] ?? '').padEnd(2, '0') || '0');
  return m[1] ? -minor : minor;
}

/** Date or timestamp from a statement ("2026-11-20", "2026-11-20 14:03:11", "20/11/2026") as a Nairobi day, or null. */
export function parseStatementDay(raw: string): string | null {
  const s = raw.trim();
  let m =
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(s);
  if (m) {
    if (m[7] && m[4]) {
      // An explicit offset: convert to the Nairobi day.
      const d = new Date(s.replace(' ', 'T'));
      if (Number.isNaN(d.getTime())) return null;
      return new Date(d.getTime() + 3 * 3_600_000).toISOString().slice(0, 10);
    }
    return validDay(`${m[1]}-${m[2]}-${m[3]}`);
  }
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?$/.exec(s);
  if (m) return validDay(`${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`);
  return null;
}

function validDay(iso: string): string | null {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
}

export interface StatementRow {
  line: number;
  reference: string;
  amountMinor: number;
  day: string;
  statementStatus: string | null;
}

export interface StatementParseResult {
  rows: StatementRow[];
  /** Lines that could not be read, with the reason (never silently dropped). */
  rejected: Array<{ line: number; reason: string }>;
}

const HEADER_ALIASES = {
  reference: [
    'reference',
    'receipt',
    'receipt_no',
    'receipt_number',
    'receipt no',
    'transaction_id',
    'ref',
  ],
  amount: ['amount', 'paid_in', 'paid in', 'credit', 'value'],
  date: ['date', 'completion_time', 'completion time', 'transaction_date', 'time', 'timestamp'],
  status: ['status', 'transaction_status', 'details'],
} as const;

const norm = (h: string) =>
  h
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

/** Reads a provider statement CSV: a header row naming the reference, amount and date columns (status optional). */
export function parseStatement(text: string): StatementParseResult {
  const table = parseCsv(text);
  if (table.length === 0)
    return { rows: [], rejected: [{ line: 1, reason: 'The file is empty.' }] };
  const head = table[0]!.map(norm);
  const col = (names: readonly string[]) => head.findIndex((h) => names.map(norm).includes(h));
  const ci = {
    reference: col(HEADER_ALIASES.reference),
    amount: col(HEADER_ALIASES.amount),
    date: col(HEADER_ALIASES.date),
    status: col(HEADER_ALIASES.status),
  };
  const missing = (['reference', 'amount', 'date'] as const).filter((k) => ci[k] < 0);
  if (missing.length > 0) {
    return {
      rows: [],
      rejected: [{ line: 1, reason: `The header is missing a ${missing.join(', ')} column.` }],
    };
  }
  const rows: StatementRow[] = [];
  const rejected: Array<{ line: number; reason: string }> = [];
  table.slice(1).forEach((cells, idx) => {
    const line = idx + 2;
    const reference = (cells[ci.reference] ?? '').trim();
    const amountMinor = parseMinor(cells[ci.amount] ?? '');
    const day = parseStatementDay(cells[ci.date] ?? '');
    if (!reference) rejected.push({ line, reason: 'No reference.' });
    else if (amountMinor === null) rejected.push({ line, reason: 'The amount is not a number.' });
    else if (!day) rejected.push({ line, reason: 'The date is not recognised.' });
    else {
      rows.push({
        line,
        reference,
        amountMinor,
        day,
        statementStatus: ci.status >= 0 ? (cells[ci.status] ?? '').trim() || null : null,
      });
    }
  });
  return { rows, rejected };
}

export interface LedgerPayment {
  id: string;
  providerReference: string | null;
  receiptNumber: string | null;
  amountMinor: number;
  status: string;
  /** Nairobi day the payment completed, null when it has not. */
  day: string | null;
}

export type ReconcileOutcome = 'MATCHED' | 'MISMATCHED' | 'UNMATCHED';

export interface ReconcileLine {
  line: number;
  reference: string;
  statementAmountMinor: number;
  statementDay: string;
  outcome: ReconcileOutcome;
  paymentId: string | null;
  paymentAmountMinor: number | null;
  paymentStatus: string | null;
  /** Why a line is MISMATCHED or UNMATCHED, in words a finance officer can act on. */
  issues: string[];
}

export interface ReconcileSummary {
  statementRows: number;
  matched: number;
  mismatched: number;
  unmatched: number;
  duplicates: number;
  missingFromStatement: number;
  statementTotalMinor: number;
  matchedTotalMinor: number;
}

const SETTLED = new Set(['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED']);
const dayMs = (d: string) => new Date(`${d}T00:00:00Z`).getTime();

/**
 * Matches statement lines to payments by provider reference or receipt number. A line is MATCHED when the amount
 * is equal, the payment is settled and the day is within `toleranceDays` of the statement day; MISMATCHED when the
 * payment exists but one of those differs; UNMATCHED when no payment has that reference. A reference that appears
 * twice in the statement is flagged on its second line. Payments in the statement's date range that the statement
 * does not list are returned separately (`missing`). Nothing is corrected automatically.
 */
export function reconcile(
  statement: readonly StatementRow[],
  payments: readonly LedgerPayment[],
  toleranceDays = 1,
): { lines: ReconcileLine[]; missing: LedgerPayment[]; summary: ReconcileSummary } {
  const byRef = new Map<string, LedgerPayment>();
  for (const p of payments) {
    if (p.receiptNumber) byRef.set(p.receiptNumber.toUpperCase(), p);
    if (p.providerReference) byRef.set(p.providerReference.toUpperCase(), p);
  }
  const seen = new Set<string>();
  const used = new Set<string>();
  let duplicates = 0;
  let matchedTotal = 0;
  const lines: ReconcileLine[] = statement.map((s) => {
    const key = s.reference.toUpperCase();
    const p = byRef.get(key);
    const issues: string[] = [];
    const dupe = seen.has(key);
    seen.add(key);
    if (dupe) {
      duplicates += 1;
      issues.push('This reference appears more than once in the statement.');
    }
    const base = {
      line: s.line,
      reference: s.reference,
      statementAmountMinor: s.amountMinor,
      statementDay: s.day,
    };
    if (!p) {
      issues.push('No payment in Atarah has this reference.');
      return {
        ...base,
        outcome: 'UNMATCHED' as const,
        paymentId: null,
        paymentAmountMinor: null,
        paymentStatus: null,
        issues,
      };
    }
    used.add(p.id);
    if (p.amountMinor !== s.amountMinor) {
      issues.push(
        `Amount differs: statement ${s.amountMinor / 100}, Atarah ${p.amountMinor / 100}.`,
      );
    }
    if (!SETTLED.has(p.status)) issues.push(`The payment is ${p.status}, not settled.`);
    if (p.day) {
      const gap = Math.abs(dayMs(p.day) - dayMs(s.day)) / 86_400_000;
      if (gap > toleranceDays) issues.push(`Date differs: statement ${s.day}, Atarah ${p.day}.`);
    } else if (SETTLED.has(p.status)) issues.push('The payment has no completion date.');
    const ok = issues.length === 0;
    if (ok) matchedTotal += s.amountMinor;
    return {
      ...base,
      outcome: ok ? ('MATCHED' as const) : ('MISMATCHED' as const),
      paymentId: p.id,
      paymentAmountMinor: p.amountMinor,
      paymentStatus: p.status,
      issues,
    };
  });
  const missing = payments.filter((p) => SETTLED.has(p.status) && !used.has(p.id));
  return {
    lines,
    missing,
    summary: {
      statementRows: statement.length,
      matched: lines.filter((l) => l.outcome === 'MATCHED').length,
      mismatched: lines.filter((l) => l.outcome === 'MISMATCHED').length,
      unmatched: lines.filter((l) => l.outcome === 'UNMATCHED').length,
      duplicates,
      missingFromStatement: missing.length,
      statementTotalMinor: statement.reduce((a, s) => a + s.amountMinor, 0),
      matchedTotalMinor: matchedTotal,
    },
  };
}

/** Spreadsheet formula injection guard plus CSV quoting for exported cells. */
export function csvCell(v: string | number | null | undefined): string {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v === 'string') s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const money = (minor: number): string => (minor / 100).toFixed(2);
