import Link from 'next/link';
import { ArticleCardView } from '@/components/cards';
import { api, pagedOf } from '@/lib/api';
import { humanise } from '@/lib/format';
import { pageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ tag?: string; page?: string }> };

export async function generateMetadata({ searchParams }: Props) {
  const { tag } = await searchParams;
  const t = tag?.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60);
  return pageMetadata({
    title: t ? `Articles about ${humanise(t)}` : 'Articles for Kenyan creatives',
    description: 'Guides, stories and news for creatives in Kenya from Atarah and its partners.',
    path: t ? `/articles?tag=${t}` : '/articles',
  });
}

export default async function ArticlesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const tag = sp.tag?.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60) || undefined;
  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);
  const [articles, categories] = await Promise.all([
    api.articles({ page, limit: 9, tag }),
    api.categories(),
  ]);
  const list = pagedOf(articles);
  const pages = Math.max(1, Math.ceil(list.total / list.pageSize));
  const href = (p: number) =>
    `/articles?${new URLSearchParams({ ...(tag ? { tag } : {}), ...(p > 1 ? { page: String(p) } : {}) }).toString()}`.replace(/\?$/, '');

  return (
    <div className="wrap" style={{ paddingTop: 32 }}>
      <h1>{tag ? `Articles about ${humanise(tag)}` : 'Articles'}</h1>
      <p className="lede">
        Guides, stories and news for creatives in Kenya.{' '}
        <Link href="/rss.xml">Subscribe with RSS</Link>
      </p>
      {categories?.data.length ? (
        <nav aria-label="Categories">
          <ul className="chips">
            <li>
              <Link className="chip" href="/articles" aria-current={!tag ? 'true' : undefined}>
                All
              </Link>
            </li>
            {categories.data.map((c) => (
              <li key={c.tag}>
                <Link
                  className="chip"
                  href={`/articles?tag=${encodeURIComponent(c.tag)}`}
                  aria-current={tag === c.tag ? 'true' : undefined}
                >
                  {humanise(c.tag)} ({c.count})
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      {list.items.length ? (
        <ul className="grid">
          {list.items.map((a) => (
            <ArticleCardView key={a.id} a={a} />
          ))}
        </ul>
      ) : (
        <p className="empty">No articles here yet.</p>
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
