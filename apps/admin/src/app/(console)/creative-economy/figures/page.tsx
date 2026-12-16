import { errorOf } from '@/lib/api';
import { can, currentAdmin } from '@/lib/admin';
import { dataQuality, statsStatus } from '@/lib/economy-api';
import { RefreshButton } from './refresh-button';

export const metadata = { title: 'Figures and data quality' };

const when = (iso: string | null): string =>
  iso ? new Date(iso).toLocaleString('en-KE') : 'Never';

export default async function FiguresPage() {
  const me = await currentAdmin();
  if (!can(me.permissions, 'creative-economy.manage')) {
    return (
      <div className="card empty" role="alert">
        You do not have access to Creative Economy.
      </div>
    );
  }
  const [stats, quality] = await Promise.all([statsStatus(), dataQuality()]);

  return (
    <>
      <div className="page-head">
        <h1>Figures and data quality</h1>
        <p>
          County figures are rebuilt every night at 02:30 Nairobi time. Members who hide their
          county are never counted, and counts below 5 are shown to members as “Fewer than 5”.
        </p>
      </div>
      <section
        className="card"
        aria-label="County figures"
        style={{ padding: 20, display: 'grid', gap: 12 }}
      >
        <h2>County figures</h2>
        {stats.data ? (
          <dl style={{ margin: 0, display: 'grid', gap: 4 }}>
            <div>
              <dt className="muted">Oldest county figure</dt>
              <dd style={{ margin: 0 }}>{when(stats.data.data.lastComputedAt)}</dd>
            </div>
            <div>
              <dt className="muted">Counties with figures</dt>
              <dd style={{ margin: 0 }}>
                {stats.data.data.countiesWithStats} of {stats.data.data.countiesTotal}
              </dd>
            </div>
            <div>
              <dt className="muted">Creatives counted</dt>
              <dd style={{ margin: 0 }}>{stats.data.data.creatives}</dd>
            </div>
          </dl>
        ) : (
          <p className="alert" role="alert">
            {errorOf(stats.error, stats.response).message}
          </p>
        )}
        <RefreshButton />
      </section>

      <section
        className="card"
        aria-label="Data quality"
        style={{ padding: 20, display: 'grid', gap: 16, marginTop: 16 }}
      >
        <h2>Data quality</h2>
        {!quality.data ? (
          <p className="alert" role="alert">
            {errorOf(quality.error, quality.response).message}
          </p>
        ) : (
          <>
            <p className="muted" style={{ margin: 0 }}>
              Checked {when(quality.data.data.generatedAt)}.
            </p>
            {quality.data.data.checks.map((c) => (
              <details key={c.key} open={c.count > 0 && c.count <= 5}>
                <summary>
                  <strong>{c.title}</strong>: {c.count}
                </summary>
                {c.items.length === 0 ? (
                  <p className="muted">Nothing to fix.</p>
                ) : (
                  <ul>
                    {c.items.map((i) => (
                      <li key={`${c.key}-${i.id}`}>
                        {i.label}
                        {i.detail ? <span className="muted"> ({i.detail})</span> : null}
                      </li>
                    ))}
                  </ul>
                )}
                {c.count > c.items.length ? (
                  <p className="muted">Showing the first {c.items.length}.</p>
                ) : null}
              </details>
            ))}
          </>
        )}
      </section>
    </>
  );
}
