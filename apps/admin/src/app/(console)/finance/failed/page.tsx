import Link from 'next/link';
import { Pagination } from '@/components/ui/data-table';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { FAILED_KINDS, kindLabel } from '@/lib/finance';
import { listFailedPayments } from '@/lib/finance-api';
import { PAYMENT_PURPOSES, PURPOSE_LABEL } from '@/lib/payments';
import { FailedTable, NoAccess } from '../finance-ui';

export const metadata = { title: 'Failed payments' };

type SearchParams = Promise<{ kind?: string; purpose?: string; page?: string }>;

const pick = (v: string | undefined, allowed: readonly string[]) =>
  v && allowed.includes(v) ? v : undefined;

export default async function FailedPaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const me = await currentAdmin();
  if (!can(me.permissions, 'finance.view')) {
    return <NoAccess what="You do not have access to Finance." />;
  }
  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);
  const kind = pick(sp.kind, FAILED_KINDS);
  const purpose = pick(sp.purpose, PAYMENT_PURPOSES);
  const { data, error, response } = await listFailedPayments({ page, limit: 20, kind, purpose });
  const filtered = Boolean(kind || purpose);

  return (
    <>
      <div className="page-head">
        <h1>Failed payments</h1>
        <p>
          Payments that failed, were cancelled, or are stuck without an answer from the provider.
          Open one to re-check it with the provider or refund it in Payments.
        </p>
      </div>
      <section className="card" aria-label="Failed payments">
        <form className="filters" role="search" method="get">
          <label className="field">
            Kind
            <select className="select" name="kind" defaultValue={kind ?? ''}>
              <option value="">Any</option>
              {FAILED_KINDS.map((k) => (
                <option key={k} value={k}>
                  {kindLabel(k)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            For
            <select className="select" name="purpose" defaultValue={purpose ?? ''}>
              <option value="">Any</option>
              {PAYMENT_PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {PURPOSE_LABEL[p]}
                </option>
              ))}
            </select>
          </label>
          <button className="button" type="submit">
            Apply
          </button>
          {filtered ? (
            <Link className="button secondary" href="/finance/failed">
              Clear
            </Link>
          ) : null}
        </form>
        {!data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(error, response).message}
          </p>
        ) : (
          <>
            <FailedTable rows={data.data} filtered={filtered} />
            {data.meta ? (
              <Pagination
                meta={data.meta as { page: number; limit: number; total: number }}
                basePath="/finance/failed"
                query={{ kind, purpose }}
              />
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
