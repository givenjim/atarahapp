import { api } from '@/lib/api';
import { abs } from '@/lib/seo';
import { buildRss } from '@/lib/rss';

export const dynamic = 'force-dynamic';

/** RSS 2.0 feed of the latest published articles. */
export async function GET(): Promise<Response> {
  const res = await api.articles({ limit: 30 }).catch(() => null);
  const xml = buildRss(
    {
      title: 'Atarah articles',
      link: abs('/articles'),
      self: abs('/rss.xml'),
      description: 'Guides, stories and news for creatives in Kenya.',
    },
    (res?.data ?? []).map((a) => ({
      title: a.title,
      link: abs(`/articles/${a.slug}`),
      guid: abs(`/articles/${a.slug}`),
      description: a.summary,
      pubDate: new Date(a.publishedAt),
      categories: a.tags,
      author: a.authorName,
    })),
  );
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  });
}
