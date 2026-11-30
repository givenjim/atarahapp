import { DataTable } from '@/components/ui/data-table';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { apiRange, parseFinanceRange, shortDate } from '@/lib/finance';
import { getFinancePayouts, getMentorshipEarnings } from '@/lib/finance-api';
import { formatMoney } from '@/lib/payments';
import { DaysTable, NoAccess, RangeForm, Tile } from '../finance-ui';

export const metadata = { title: 'Mentorship earnings' };

type SearchParams = Promise<{ from?: string; to?: string }>;

export default async function MentorshipEarningsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const me = await currentAdmin();
  if (!can(me.permissions, 'finance.view')) {
    return <NoAccess what="You do not have access to Finance." />;
  }
  const range = parseFinanceRange(sp);
  const q = apiRange(range);
  const [earnings, payouts] = await Promise.all([getMentorshipEarnings(q), getFinancePayouts(q)]);

  return (
    <>
      <div className="page-head">
        <h1>Mentorship earnings</h1>
        <p>
          Paid mentorship sessions: what was collected, Atarah&apos;s fee and what is owed to
          mentors. Refunds waiting for a payout are held back from each mentor&apos;s net.
        </p>
      </div>
      <RangeForm range={range} action="/finance/mentorship" />
      {!earnings.data ? (
        <p className="alert" role="alert">
          {errorOf(earnings.error, earnings.response).message}
        </p>
      ) : (
        <>
          <p className="muted">
            {shortDate(earnings.data.data.from)} to {shortDate(earnings.data.data.to)}
          </p>
          <section className="stats" aria-label="Mentorship totals">
            <Tile label="Sessions" value={earnings.data.data.sessions} />
            <Tile label="Gross collected" value={formatMoney(earnings.data.data.grossMinor)} />
            <Tile label="Refunded" value={formatMoney(earnings.data.data.refundedMinor)} />
            <Tile label="Platform fee" value={formatMoney(earnings.data.data.platformFeeMinor)} />
            <Tile
              label="Owed to mentors"
              value={formatMoney(earnings.data.data.mentorNetMinor)}
              note="After refunds, before pending manual refunds"
            />
          </section>
          <section className="card" aria-label="Mentorship earnings by day">
            <DaysTable days={earnings.data.data.days} caption="Mentorship earnings by day" />
          </section>
        </>
      )}
      <h2 style={{ marginTop: 24 }}>Payouts by mentor</h2>
      <section className="card" aria-label="Payouts by mentor">
        {!payouts.data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(payouts.error, payouts.response).message}
          </p>
        ) : (
          <DataTable
            caption="Payouts by mentor"
            rows={payouts.data.data.rows}
            rowKey={(r) => `${r.mentorUserId}-${r.currency}`}
            empty="No mentor earnings in this range."
            columns={[
              {
                key: 'mentor',
                header: 'Mentor',
                render: (r) => (
                  <>
                    <strong>{r.mentorName}</strong>
                    <div className="muted">{r.mentorEmail ?? ''}</div>
                  </>
                ),
              },
              { key: 'sessions', header: 'Sessions', render: (r) => r.sessions },
              {
                key: 'gross',
                header: 'Gross',
                render: (r) => formatMoney(r.grossMinor, r.currency),
              },
              {
                key: 'refunded',
                header: 'Refunded',
                render: (r) => formatMoney(r.refundedMinor, r.currency),
              },
              {
                key: 'pending',
                header: 'Pending refunds',
                render: (r) => formatMoney(r.pendingRefundMinor, r.currency),
              },
              {
                key: 'fee',
                header: 'Platform fee',
                render: (r) => formatMoney(r.platformFeeMinor, r.currency),
              },
              {
                key: 'net',
                header: 'Net owed',
                render: (r) => <strong>{formatMoney(r.netMinor, r.currency)}</strong>,
              },
            ]}
          />
        )}
      </section>
    </>
  );
}
