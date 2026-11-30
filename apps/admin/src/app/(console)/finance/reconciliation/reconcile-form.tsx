'use client';

import { useState } from 'react';
import { reconcileAction, type ReconcileResult } from '@/app/finance-actions';
import { DataTable } from '@/components/ui/data-table';
import { ReauthDialog } from '@/components/ui/reauth-dialog';
import { useReauth } from '@/components/ui/use-reauth';
import { groupLines, OUTCOME_LABEL, statementProblem } from '@/lib/finance';
import type { ReconcileReport } from '@/lib/finance-api';
import { formatMoney, statusLabel } from '@/lib/payments';
import Link from 'next/link';
import { Tile } from '../finance-ui';

type Line = ReconcileReport['lines'][number];

const lineColumns = (caption: string) => ({
  caption,
  rowKey: (l: Line) => String(l.line),
  columns: [
    { key: 'line', header: 'Line', render: (l: Line) => l.line },
    { key: 'ref', header: 'Reference', render: (l: Line) => l.reference },
    {
      key: 'statement',
      header: 'On the statement',
      render: (l: Line) => (
        <>
          {formatMoney(l.statementAmountMinor)}
          <div className="muted">{l.statementDay}</div>
        </>
      ),
    },
    {
      key: 'payment',
      header: 'Our payment',
      render: (l: Line) =>
        l.paymentId ? (
          <>
            <Link href={`/payments/${l.paymentId}`}>
              {l.paymentAmountMinor === null || l.paymentAmountMinor === undefined
                ? 'Open payment'
                : formatMoney(l.paymentAmountMinor)}
            </Link>
            {l.paymentStatus ? <div className="muted">{statusLabel(l.paymentStatus)}</div> : null}
          </>
        ) : (
          '—'
        ),
    },
    {
      key: 'issues',
      header: 'What differs',
      render: (l: Line) =>
        l.issues.length ? (
          <ul className="plain-list">
            {l.issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        ) : (
          (OUTCOME_LABEL[l.outcome] ?? l.outcome)
        ),
    },
  ],
});

/** The report: summary tiles, then what needs a look. It only compares; nothing is changed. */
export function ReconcileReportView({ report }: { report: ReconcileReport }) {
  const s = report.summary;
  const groups = groupLines(report.lines);
  const mismatched = lineColumns('Statement lines that do not match');
  const unmatched = lineColumns('Statement lines with no payment');
  return (
    <>
      <p className="notice" role="status">
        This report only compares. Nothing was changed.
      </p>
      <section className="stats" aria-label="Reconciliation summary">
        <Tile label="Statement rows" value={s.statementRows} />
        <Tile
          label="Matched"
          value={s.matched}
          note={`${formatMoney(s.matchedTotalMinor)} of ${formatMoney(s.statementTotalMinor)}`}
        />
        <Tile label="Do not match" value={s.mismatched} />
        <Tile label="No payment found" value={s.unmatched} />
        <Tile label="Duplicates on the statement" value={s.duplicates} />
        <Tile label="Missing from the statement" value={s.missingFromStatement} />
      </section>
      <h2>Do not match</h2>
      <section className="card" aria-label="Mismatched lines">
        <DataTable
          {...mismatched}
          rows={groups.mismatched}
          empty="No statement lines disagree with our payments."
        />
      </section>
      <h2 style={{ marginTop: 24 }}>No payment found</h2>
      <section className="card" aria-label="Unmatched lines">
        <DataTable
          {...unmatched}
          rows={groups.unmatched}
          empty="Every statement line has a payment."
        />
      </section>
      <h2 style={{ marginTop: 24 }}>Missing from the statement</h2>
      <p className="muted">
        Paid on our side in the statement period, but not listed on the statement.
      </p>
      <section className="card" aria-label="Missing from the statement">
        <DataTable
          caption="Payments missing from the statement"
          rows={report.missing}
          rowKey={(m) => m.paymentId}
          empty="Nothing is missing."
          columns={[
            {
              key: 'payment',
              header: 'Payment',
              render: (m) => <Link href={`/payments/${m.paymentId}`}>Open payment</Link>,
            },
            { key: 'receipt', header: 'Receipt', render: (m) => m.receiptNumber ?? '—' },
            { key: 'amount', header: 'Amount', render: (m) => formatMoney(m.amountMinor) },
            { key: 'day', header: 'Day', render: (m) => m.day ?? '—' },
          ]}
        />
      </section>
      {report.rejected.length > 0 ? (
        <>
          <h2 style={{ marginTop: 24 }}>Lines that could not be read</h2>
          <section className="card" aria-label="Unreadable lines">
            <DataTable
              caption="Statement lines that could not be read"
              rows={report.rejected}
              rowKey={(r) => String(r.line)}
              columns={[
                { key: 'line', header: 'Line', render: (r) => r.line },
                { key: 'reason', header: 'Problem', render: (r) => r.reason },
              ]}
            />
          </section>
        </>
      ) : null}
    </>
  );
}

/**
 * Upload a provider statement (CSV) and compare it with our payments. The file is read in the browser and sent as
 * text; the API needs a fresh authenticator code and answers with a report. Nothing is saved or changed.
 */
export function ReconcileForm() {
  const [file, setFile] = useState<File | null>(null);
  const [tolerance, setTolerance] = useState('1');
  const [report, setReport] = useState<ReconcileReport | null>(null);
  const { attempt, pending, error, setError, reauth } = useReauth();

  const send = async () => {
    const problem = statementProblem(file);
    if (problem || !file) return setError(problem);
    setError(null);
    setReport(null);
    const csv = await file.text();
    attempt(
      async () => {
        const r: ReconcileResult = await reconcileAction({ csv, toleranceDays: tolerance });
        if (r.ok) {
          setReport(r.report);
          return { ok: true };
        }
        return r;
      },
      () => undefined,
    );
  };

  return (
    <>
      <section className="card" aria-label="Compare a statement" style={{ padding: 20 }}>
        <form
          className="filters"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <label className="field">
            Provider statement (CSV)
            <input
              className="input"
              type="file"
              name="statement"
              accept=".csv,text/csv,text/plain"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
          <label className="field">
            Days the dates may differ by
            <input
              className="input"
              type="number"
              name="tolerance"
              min={0}
              max={5}
              value={tolerance}
              onChange={(e) => setTolerance(e.target.value)}
            />
          </label>
          <button className="button" type="submit" disabled={pending}>
            {pending ? 'Comparing…' : 'Compare'}
          </button>
        </form>
        <p className="muted">
          The first row must name the reference, amount and date columns (status is optional). At
          most 1 MB and 5,000 rows. You will be asked for an authenticator code.
        </p>
        {error ? (
          <p className="alert" role="alert">
            {error}
          </p>
        ) : null}
      </section>
      {report ? <ReconcileReportView report={report} /> : null}
      <ReauthDialog {...reauth} />
    </>
  );
}
