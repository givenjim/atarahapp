import Link from 'next/link';
import type { ReactNode } from 'react';
import { DataTable } from '@/components/ui/data-table';
import {
  integrityBanner,
  kindLabel,
  shortDate,
  statusRows,
  sumPurposes,
  type FinanceRange,
  type Integrity,
} from '@/lib/finance';
import type { FailedPayment, FinanceSummary } from '@/lib/finance-api';
import { formatMoney, PURPOSE_LABEL, statusLabel } from '@/lib/payments';

/** One headline number. */
export function Tile({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="card stat" role="group" aria-label={label}>
      <strong>{value}</strong>
      <span>{label}</span>
      {note ? <span className="muted">{note}</span> : null}
    </div>
  );
}

/** From / To form shared by the finance pages; hidden fields keep other filters. */
export function RangeForm({
  range,
  action,
  hidden,
}: {
  range: FinanceRange;
  action: string;
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <section className="card" aria-label="Date range">
      <form className="filters" role="search" method="get" action={action}>
        {Object.entries(hidden ?? {}).map(([k, v]) =>
          v ? <input key={k} type="hidden" name={k} value={v} /> : null,
        )}
        <label className="field">
          From
          <input className="input" type="date" name="from" defaultValue={range.from} />
        </label>
        <label className="field">
          To
          <input className="input" type="date" name="to" defaultValue={range.to} />
        </label>
        <button className="button" type="submit">
          Apply
        </button>
        <Link className="button secondary" href={action}>
          Last 30 days
        </Link>
      </form>
      <p className="muted notice" style={{ margin: '0 16px 16px' }}>
        Leave both blank for the last 30 days. Days are Nairobi days and the end day is included.
        Choose up to 366 days.
      </p>
      {range.problem ? (
        <p className="alert notice" role="alert">
          {range.problem} Showing the last 30 days instead.
        </p>
      ) : null}
    </section>
  );
}

/** "Ledger reconciles" or "Ledger does NOT reconcile", from the all-time integrity check. */
export function IntegrityBanner({ integrity }: { integrity: Integrity }) {
  const b = integrityBanner(integrity, (m) => formatMoney(m));
  return (
    <section
      className={`banner ${b.ok ? 'ok' : 'bad'}`}
      role={b.ok ? 'status' : 'alert'}
      aria-label="Ledger integrity"
    >
      <h2>{b.title}</h2>
      <p>{b.detail}</p>
    </section>
  );
}

export const NoAccess = ({ what }: { what: string }) => (
  <div className="card empty" role="alert">
    {what}
  </div>
);

export function SummaryView({ s, search }: { s: FinanceSummary; search: string }) {
  const all = sumPurposes(s.byPurpose);
  const statuses = statusRows(s.paymentsByStatus);
  return (
    <>
      <IntegrityBanner integrity={s.integrity} />
      <p className="muted">
        {shortDate(s.from)} to {shortDate(s.to)}. The integrity check above covers all time, not
        just this range.
      </p>
      <section className="stats" aria-label="Totals for the range">
        <Tile
          label="Gross collected"
          value={formatMoney(all.grossMinor)}
          note={`${all.payments} payments`}
        />
        <Tile label="Refunded" value={formatMoney(all.refundedMinor)} />
        <Tile label="Platform fee" value={formatMoney(all.platformFeeMinor)} />
        <Tile label="Net" value={formatMoney(all.netMinor)} note="After refunds" />
        <Tile
          label="Failed payments waiting"
          value={s.failedQueue}
          note={<Link href="/finance/failed">Open the queue</Link>}
        />
        <Tile label="Refunds waiting for payout" value={s.pendingRefunds} />
      </section>
      <section className="card" aria-label="By purpose">
        <DataTable
          caption="Totals by purpose"
          rows={s.byPurpose}
          rowKey={(r) => r.purpose}
          empty="No payments in this range."
          columns={[
            { key: 'purpose', header: 'For', render: (r) => PURPOSE_LABEL[r.purpose] ?? r.purpose },
            { key: 'payments', header: 'Payments', render: (r) => r.payments },
            { key: 'gross', header: 'Gross', render: (r) => formatMoney(r.grossMinor) },
            { key: 'refunded', header: 'Refunded', render: (r) => formatMoney(r.refundedMinor) },
            { key: 'fee', header: 'Platform fee', render: (r) => formatMoney(r.platformFeeMinor) },
            {
              key: 'net',
              header: 'Net',
              render: (r) => <strong>{formatMoney(r.netMinor)}</strong>,
            },
          ]}
        />
      </section>
      <section className="card" aria-label="Payments by status" style={{ marginTop: 16 }}>
        <DataTable
          caption="Payments by status"
          rows={statuses}
          rowKey={(r) => r.status}
          empty="No payments in this range."
          columns={[
            { key: 'status', header: 'Status', render: (r) => statusLabel(r.status) },
            { key: 'count', header: 'Payments', render: (r) => r.count },
          ]}
        />
      </section>
      <p className="muted" style={{ marginTop: 16 }}>
        <Link href={`/finance/membership${search}`}>Membership revenue</Link> ·{' '}
        <Link href={`/finance/mentorship${search}`}>Mentorship earnings</Link>
      </p>
    </>
  );
}

type Day = { day: string; payments: number; grossMinor: number; refundedMinor: number };

/** Day-by-day table used by the membership and mentorship pages. */
export function DaysTable({ days, caption }: { days: Day[]; caption: string }) {
  return (
    <DataTable
      caption={caption}
      rows={days}
      rowKey={(d) => d.day}
      empty="Nothing was collected in this range."
      columns={[
        { key: 'day', header: 'Day', render: (d) => d.day },
        { key: 'payments', header: 'Payments', render: (d) => d.payments },
        { key: 'gross', header: 'Gross', render: (d) => formatMoney(d.grossMinor) },
        { key: 'refunded', header: 'Refunded', render: (d) => formatMoney(d.refundedMinor) },
        {
          key: 'net',
          header: 'After refunds',
          render: (d) => formatMoney(d.grossMinor - d.refundedMinor),
        },
      ]}
    />
  );
}

/** The failed-payments queue; every row opens the payment in Payments. */
export function FailedTable({ rows, filtered }: { rows: FailedPayment[]; filtered: boolean }) {
  return (
    <DataTable
      caption="Failed payments"
      rows={rows}
      rowKey={(p) => p.id}
      empty={
        filtered ? 'No payments match these filters.' : 'Nothing is waiting. No failed payments.'
      }
      columns={[
        {
          key: 'when',
          header: 'Started',
          render: (p) => <Link href={`/payments/${p.id}`}>{shortDate(p.createdAt)}</Link>,
        },
        {
          key: 'payer',
          header: 'Payer',
          render: (p) => <Link href={`/users/${p.payerId}`}>{p.payerName}</Link>,
        },
        { key: 'amount', header: 'Amount', render: (p) => formatMoney(p.amountMinor, p.currency) },
        { key: 'for', header: 'For', render: (p) => PURPOSE_LABEL[p.purpose] ?? p.purpose },
        {
          key: 'kind',
          header: 'Kind',
          render: (p) => (
            <>
              <span className={`pill ${p.kind === 'STUCK' ? 'warning' : 'danger'}`}>
                {kindLabel(p.kind)}
              </span>
              <div className="muted">{statusLabel(p.status)}</div>
            </>
          ),
        },
        {
          key: 'why',
          header: 'Why',
          render: (p) => (
            <>
              {p.failureReason ?? '—'}
              {p.failureCode ? <div className="muted">{p.failureCode}</div> : null}
              {p.queryAttempts > 0 ? (
                <div className="muted">
                  Checked {p.queryAttempts} time{p.queryAttempts === 1 ? '' : 's'}
                </div>
              ) : null}
            </>
          ),
        },
        {
          key: 'open',
          header: '',
          render: (p) => <Link href={`/payments/${p.id}`}>Open payment</Link>,
        },
      ]}
    />
  );
}
