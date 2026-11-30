import { DataTable } from '@/components/ui/data-table';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { getPayoutReport } from '@/lib/mentorship-api';
import { dateParam, formatMoney, when } from '@/lib/mentorship';

export const metadata = { title: 'Mentor payouts' };

type SearchParams = Promise<{ from?: string; to?: string }>;

export default async function PayoutsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const me = await currentAdmin();
  if (!can(me.permissions, 'mentor.manage')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Mentorship.
      </div>
    );
  }
  if (!can(me.permissions, 'payment.view')) {
    return (
      <div className="card empty" role="alert">
        The payout report needs the payment view permission, which your role does not have.
      </div>
    );
  }
  const from = dateParam(sp.from);
  const to = dateParam(sp.to);
  const { data, error, response } = await getPayoutReport({ from, to });
  const csvQuery = new URLSearchParams();
  if (from) csvQuery.set('from', from);
  if (to) csvQuery.set('to', to);
  const csvHref = `/mentorship/payouts/csv${csvQuery.size ? `?${csvQuery}` : ''}`;

  return (
    <>
      <div className="page-head">
        <h1>Mentor payouts</h1>
        <p>
          What each mentor is owed for the period: money received, refunds, Atarah&apos;s fee and
          the net. Refunds waiting for a payout are held back from the net.
        </p>
      </div>
      <section className="card" aria-label="Payout report">
        <div className="toolbar">
          <form method="get" className="filters" aria-label="Report period">
            <label>
              From <input className="input" type="date" name="from" defaultValue={from ?? ''} />
            </label>
            <label>
              To <input className="input" type="date" name="to" defaultValue={to ?? ''} />
            </label>
            <button type="submit" className="button small">
              Show
            </button>
          </form>
          <a className="button secondary small" href={csvHref} download>
            Download CSV
          </a>
        </div>
        {!data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(error, response).message}
          </p>
        ) : (
          <>
            <p className="muted" style={{ margin: '0 16px' }}>
              {when(data.data.from)} to {when(data.data.to)}
            </p>
            <DataTable
              caption="Payouts by mentor"
              rows={data.data.rows}
              rowKey={(r) => `${r.mentorUserId}-${r.currency}`}
              empty="No mentor earnings in this period."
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
          </>
        )}
      </section>
    </>
  );
}
