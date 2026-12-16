import Link from 'next/link';
import { OpportunityCardView } from '@/components/cards';
import { api, pagedOf } from '@/lib/api';
import { humanise } from '@/lib/format';
import { OPPORTUNITY_TYPES } from '@/lib/opportunity-types';
import { pageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Opportunities for Kenyan creatives',
  description:
    'Funding, grants, jobs, internships, gigs and competitions for creatives in Kenya, checked and published by Atarah.',
  path: '/opportunities',
});

type Props = { searchParams: Promise<{ type?: string; page?: string }> };

export default async function OpportunitiesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const type = OPPORTUNITY_TYPES.find((t) => t === sp.type);
  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);
  const list = pagedOf(await api.opportunities({ page, limit: 12, type }));
  const pages = Math.max(1, Math.ceil(list.total / list.pageSize));
  const href = (p: number) =>
    `/opportunities?${new URLSearchParams({ ...(type ? { type } : {}), ...(p > 1 ? { page: String(p) } : {}) }).toString()}`.replace(/\?$/, '');

  return (
    <div className="wrap" style={{ paddingTop: 32 }}>
      <h1>Opportunities</h1>
      <p className="lede">
        Open calls for creatives in Kenya. Save them and track your applications in the Atarah app.
      </p>
      <nav aria-label="Opportunity types">
        <ul className="chips">
          <li>
            <Link className="chip" href="/opportunities" aria-current={!type ? 'true' : undefined}>
              All
            </Link>
          </li>
          {OPPORTUNITY_TYPES.map((t) => (
            <li key={t}>
              <Link className="chip" href={`/opportunities?type=${t}`} aria-current={type === t ? 'true' : undefined}>
                {humanise(t)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {list.items.length ? (
        <ul className="grid">
          {list.items.map((o) => (
            <OpportunityCardView key={o.id} o={o} />
          ))}
        </ul>
      ) : (
        <p className="empty">No public opportunities match right now. Check back soon.</p>
      )}
      {pages > 1 ? (
        <nav className="pager" aria-label="Pages">
          {page > 1 ? (
            <Link className="btn btn-secondary btn-small" href={href(page - 1)}>
              Previous
            </Link>
          ) : null}
          <span className="meta" style={{ alignSelf: 'center' }}>
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link className="btn btn-secondary btn-small" href={href(page + 1)}>
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
