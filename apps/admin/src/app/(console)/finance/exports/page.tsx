import { can, currentAdmin } from '@/lib/admin';
import { parseFinanceRange } from '@/lib/finance';
import { NoAccess, RangeForm } from '../finance-ui';
import { ExportButtons } from './export-buttons';

export const metadata = { title: 'Finance exports' };

type SearchParams = Promise<{ from?: string; to?: string }>;

export default async function FinanceExportsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const me = await currentAdmin();
  if (!can(me.permissions, 'finance.export')) {
    return <NoAccess what="You do not have permission to download finance exports." />;
  }
  const range = parseFinanceRange(sp);

  return (
    <>
      <div className="page-head">
        <h1>Finance exports</h1>
        <p>
          CSV files for the chosen period. Each download needs a fresh code from your authenticator
          app, and every download is recorded in the audit log. Payments carry metadata only: no
          card data and no raw provider messages.
        </p>
      </div>
      <RangeForm range={range} action="/finance/exports" />
      <section className="card" aria-label="Downloads" style={{ padding: 20 }}>
        <ExportButtons
          range={{ from: range.problem ? '' : range.from, to: range.problem ? '' : range.to }}
        />
      </section>
    </>
  );
}
