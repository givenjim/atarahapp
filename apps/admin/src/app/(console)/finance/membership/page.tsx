import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { apiRange, parseFinanceRange, shortDate } from '@/lib/finance';
import { getMembershipRevenue } from '@/lib/finance-api';
import { formatMoney } from '@/lib/payments';
import { DaysTable, NoAccess, RangeForm, Tile } from '../finance-ui';

export const metadata = { title: 'Membership revenue' };

type SearchParams = Promise<{ from?: string; to?: string }>;

export default async function MembershipRevenuePage({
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
  const { data, error, response } = await getMembershipRevenue(apiRange(range));

  return (
    <>
      <div className="page-head">
        <h1>Membership revenue</h1>
        <p>Membership payments collected and refunded, by Nairobi day.</p>
      </div>
      <RangeForm range={range} action="/finance/membership" />
      {!data ? (
        <p className="alert" role="alert">
          {errorOf(error, response).message}
        </p>
      ) : (
        <>
          <p className="muted">
            {shortDate(data.data.from)} to {shortDate(data.data.to)}
          </p>
          <section className="stats" aria-label="Membership totals">
            <Tile label="Gross collected" value={formatMoney(data.data.grossMinor)} />
            <Tile label="Refunded" value={formatMoney(data.data.refundedMinor)} />
            <Tile
              label="After refunds"
              value={formatMoney(data.data.grossMinor - data.data.refundedMinor)}
            />
            <Tile label="Payments" value={data.data.payments} />
          </section>
          <section className="card" aria-label="Membership revenue by day">
            <DaysTable days={data.data.days} caption="Membership revenue by day" />
          </section>
        </>
      )}
    </>
  );
}
