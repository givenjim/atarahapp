import Link from 'next/link';
import { DataTable, Pagination } from '@/components/ui/data-table';
import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { listPicks } from '@/lib/economy-api';
import { EndPick } from './end-pick';
import { PickForm } from './pick-form';

export const metadata = { title: 'Rising talent' };

type SearchParams = Promise<{ ended?: string; page?: string }>;

export default async function RisingTalentPage({ searchParams }: { searchParams: SearchParams }) {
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
  const ended = sp.ended === 'true';
  const { data, error, response } = await listPicks({ page, limit: 20, active: !ended });

  return (
    <>
      <div className="page-head">
        <h1>Rising talent</h1>
        <p>
          Members you chose to feature, each with the reason shown beside them. A pick is never a
          popularity score. On a county page a pick appears only when the member shows their county.
        </p>
      </div>
      <PickForm />
      <section className="card" aria-label="Picks" style={{ marginTop: 16 }}>
        <div className="toolbar">
          <nav className="filters" aria-label="Picks filter">
            <Link
              className={`button ${ended ? 'secondary' : ''}`.trim()}
              href="/creative-economy/rising-talent"
            >
              Active
            </Link>
            <Link
              className={`button ${ended ? '' : 'secondary'}`.trim()}
              href="/creative-economy/rising-talent?ended=true"
            >
              Ended
            </Link>
          </nav>
        </div>
        {!data ? (
          <p className="alert" role="alert" style={{ margin: 16 }}>
            {errorOf(error, response).message}
          </p>
        ) : (
          <>
            <DataTable
              caption="Rising talent picks"
              rows={data.data}
              rowKey={(p) => p.id}
              empty={ended ? 'No ended picks.' : 'No one is featured yet.'}
              columns={[
                {
                  key: 'member',
                  header: 'Member',
                  render: (p) => (
                    <>
                      <strong>{p.displayName}</strong>
                      <div className="muted">@{p.handle}</div>
                    </>
                  ),
                },
                {
                  key: 'county',
                  header: 'County',
                  render: (p) =>
                    p.county ? (
                      <>
                        {p.county}
                        {p.locationHidden ? (
                          <div className="muted">
                            Hidden by the member: not shown on county pages
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <span className="muted">None</span>
                    ),
                },
                { key: 'reason', header: 'Reason', render: (p) => p.reason },
                {
                  key: 'state',
                  header: 'State',
                  render: (p) =>
                    p.active ? (
                      <span className={`pill ${p.eligible ? 'success' : 'warning'}`}>
                        {p.eligible ? 'Shown' : 'Cannot be shown'}
                      </span>
                    ) : (
                      <>
                        <span className="pill">Ended</span>
                        <div className="muted">{p.endedReason}</div>
                      </>
                    ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  render: (p) => (p.active ? <EndPick id={p.id} name={p.displayName} /> : null),
                },
              ]}
            />
            {data.meta ? (
              <Pagination
                meta={data.meta as { page: number; limit: number; total: number }}
                basePath="/creative-economy/rising-talent"
                query={{ ended: ended ? 'true' : undefined }}
              />
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
