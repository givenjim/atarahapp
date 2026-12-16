import type { MetadataRoute } from 'next';
import { api, type Sitemap } from '@/lib/api';
import { abs } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const STATIC: Array<{ path: string; priority: number }> = [
  { path: '/', priority: 1 },
  { path: '/opportunities', priority: 0.9 },
  { path: '/articles', priority: 0.8 },
  { path: '/join', priority: 0.6 },
  { path: '/legal/terms', priority: 0.2 },
  { path: '/legal/privacy', priority: 0.2 },
  { path: '/legal/cookies', priority: 0.2 },
];

/** Static pages plus every public profile, opportunity and article. If the API is down only the static pages are listed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const dynamicPages: Sitemap = await api
    .sitemap()
    .then((r) => r?.data ?? { creatives: [], opportunities: [], articles: [] })
    .catch(() => ({ creatives: [], opportunities: [], articles: [] }));

  return [
    ...STATIC.map((s) => ({ url: abs(s.path), priority: s.priority, changeFrequency: 'weekly' as const })),
    ...dynamicPages.creatives.map((c) => ({
      url: abs(`/${c.handle}`),
      lastModified: new Date(c.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    ...dynamicPages.opportunities.map((o) => ({
      url: abs(`/opportunities/${o.slug}`),
      lastModified: new Date(o.updatedAt),
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
    ...dynamicPages.articles.map((a) => ({
      url: abs(`/articles/${a.slug}`),
      lastModified: new Date(a.updatedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}
