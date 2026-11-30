import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { apiRange, parseFinanceRange, rangeSearch } from '@/lib/finance';
import { getFinanceSummary } from '@/lib/finance-api';
import { NoAccess, RangeForm, SummaryView } from './finance-ui';

export const metadata = { title: 'Finance' };

type SearchParams = Promise<{ from?: string; to?: string }>;

export default async function FinanceOverviewPage({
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
  const { data, error, response } = await getFinanceSummary(apiRange(range));

  return (
    <>
      <div className="page-head">
        <h1>Finance</h1>
        <p>
          Money collected, refunded and kept as the platform fee, from the ledger. Moving money
          (refunds, re-checks) stays in Payments. Everything here is read-only.
        </p>
      </div>
      <RangeForm range={range} action="/finance" />
      {!data ? (
        <p className="alert" role="alert">
          {errorOf(error, response).message}
        </p>
      ) : (
        <SummaryView s={data.data} search={rangeSearch(range)} />
      )}
    </>
  );
}
