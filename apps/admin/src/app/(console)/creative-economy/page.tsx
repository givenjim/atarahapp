import Link from 'next/link';
import { DataTable, Pagination } from '@/components/ui/data-table';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { listCounties, listOrganisations } from '@/lib/economy-api';
import { ORG_STATUSES, ORG_TYPES, STATUS_META, TYPE_LABELS } from '@/lib/economy';
import { OrgActions } from './org-actions';
import { OrgFormDialog } from './org-form';

export const metadata = { title: 'Creative Economy' };

type SearchParams = Promise<{
  q?: string;
  status?: string;
  type?: string;
  countyId?: string;
  page?: string;
}>;

export default async function OrganisationsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const me = await currentAdmin();
  if (!can(me.permissions, 'creative-economy.manage')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Creative Economy.
      </div>
    );
  }
  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);
  const q = sp.q?.trim() || undefined;
  const status = ORG_STATUSES.find((s) => s === sp.status);
  const type = ORG_TYPES.find((t) => t === sp.type);
  const countyId = sp.countyId || undefined;
  const [{ data, error, response }, countiesRes] = await Promise.all([
    listOrganisations({ page, limit: 20, q, status, type, countyId }),
    listCounties(),
  ]);
  const counties = (countiesRes.data?.data ?? []).map((c) => ({ id: c.id, name: c.name }));
  const filtered = Boolean(q || status || type || countyId);

  return (
    <>
      <div className="page-head">
        <h1>Creative Economy</h1>
        <p>
          Organisations shown on county pages. New entries and imports are drafts; members see an
          organisation only after you publish it.
        </p>
      </div>
      <section className="card" aria-label="Organisations">
        <div className="toolbar">
          <form className="filters" role="search" method="get">
            <label className="field">
              Search
              <input
                className="input"
                type="search"
                name="q"
                defaultValue={q ?? ''}
                placeholder="Organisation name"
              />
            </label>
            <label className="field">
              Status
              <select className="select" name="status" defaultValue={status ?? ''}>
                <option value="">All</option>
                {ORG_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Type
              <select className="select" name="type" defaultValue={type ?? ''}>
                <option value="">All</option>
                {ORG_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              County
              <select className="select" name="countyId" defaultValue={countyId ?? ''}>
                <option value="">All</option>
                {counties.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="button" type="submit">
              Apply
            </button>
            {filtered ? (
              <Link className="button secondary" href="/creative-economy">
                Clear
              </Link>
            ) : null}
          </form>
          <OrgFormDialog counties={counties} />
        </div>
        {!data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(error, response).message}
          </p>
        ) : (
          <>
            <DataTable
              caption="Organisations"
              rows={data.data}
              rowKey={(o) => o.id}
              empty={filtered ? 'No organisations match those filters.' : 'No organisations yet.'}
              columns={[
                {
                  key: 'name',
                  header: 'Organisation',
                  render: (o) => (
                    <>
                      <strong>{o.name}</strong>
                      <div className="muted">{o.websiteDomain ?? 'No website'}</div>
                    </>
                  ),
                },
                { key: 'type', header: 'Type', render: (o) => o.typeLabel },
                {
                  key: 'county',
                  header: 'County',
                  render: (o) => (o.county ? o.county.name : <span className="muted">None</span>),
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (o) => (
                    <>
                      <span className={`pill ${STATUS_META[o.status].tone}`.trim()}>
                        {STATUS_META[o.status].label}
                      </span>
                      {o.verified ? <div className="muted">Verified</div> : null}
                      {o.importedAt ? <div className="muted">Imported</div> : null}
                    </>
                  ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  render: (o) => (
                    <span className="row-actions">
                      <OrgFormDialog
                        counties={counties}
                        id={o.id}
                        initial={{
                          name: o.name,
                          type: o.type as (typeof ORG_TYPES)[number],
                          countyId: o.county?.id ?? '',
                          town: o.town ?? '',
                          description: o.description ?? '',
                          website: o.website ?? '',
                          verified: o.verified,
                        }}
                      />
                      <OrgActions id={o.id} name={o.name} status={o.status} />
                    </span>
                  ),
                },
              ]}
            />
            {data.meta ? (
              <Pagination
                meta={data.meta as { page: number; limit: number; total: number }}
                basePath="/creative-economy"
                query={{ q, status, type, countyId }}
              />
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
