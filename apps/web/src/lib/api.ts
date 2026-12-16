import type { Schemas } from '@atarah/api-contracts';
import { apiBaseUrl } from './site';

/**
 * Server-side reader for the PUBLIC API. Every call is signed out: the API returns only PUBLIC sections and
 * published content, so nothing here can leak a member-only field. Pages are rendered per request
 * (`force-dynamic`), and these fetches are cached for a short time in Next's data cache.
 */

export type ArticleCard = Schemas['ArticleCardDto'];
export type Article = Schemas['ArticleDto'];
export type PublicProfile = Schemas['PublicProfileDto'];
export type ProjectCard = Schemas['ProjectCardDto'];
export type Project = Schemas['ProjectDto'];
export type LegalDocument = Schemas['LegalDocumentDto'];

// Shapes of the `public-web` endpoints (apps/backend/src/public-web); they are not in the OpenAPI document.
export interface FeaturedCreative {
  handle: string;
  displayName: string;
  headline: string | null;
  discipline: string | null;
  avatarUrl: string | null;
  updatedAt: string;
}

export interface PublicOpportunityCard {
  id: string;
  slug: string;
  type: string;
  title: string;
  summary: string;
  trust: string;
  provider: { id: string; name: string; verified: boolean; logoUrl: string | null; website: string | null };
  valueLabel: string | null;
  deadlineAt: string | null;
  daysLeft: number | null;
  urgency: 'URGENT' | 'SOON' | null;
  workMode: string;
  locationLabel: string | null;
  featured: boolean;
}

export interface PublicOpportunity extends PublicOpportunityCard {
  closed: boolean;
  about: string;
  requirements: string[];
  benefits: string[];
  applicationMethod: string;
  applicationUrl: string | null;
  applicationDomain: string | null;
  publishedAt: string | null;
  updatedAt: string;
  shareUrl: string;
}

export interface SharedCv {
  format: string;
  formatLabel: string;
  handle: string | null;
  displayName: string;
  headline: string | null;
  discipline: string | null;
  identityVerified: boolean;
  avatarDataUri: string | null;
  openToCommissions: boolean;
  bio: string | null;
  location: string | null;
  skills: Array<{ name: string; level: string | null; verified: boolean }> | null;
  projects: Array<{
    title: string;
    role: string | null;
    client: string | null;
    year: number | null;
    category: string;
    description: string | null;
    outcome: string | null;
    skills: string[];
    links: Array<{ label: string; url: string }>;
  }> | null;
  experience: Array<{
    title: string;
    organisation: string;
    location: string | null;
    start: string;
    end: string | null;
    current: boolean;
    description?: string | null;
  }> | null;
  achievements: Array<{
    type: string;
    title: string;
    issuer: string | null;
    year: number | null;
    description: string | null;
  }> | null;
  services: Array<{ title: string; description: string | null; price: string | null }> | null;
  links: Array<{ label: string; url: string }> | null;
  contact: { email: string | null; phone: string | null } | null;
  included: string[];
  withheld: string[];
}

export interface Sitemap {
  creatives: Array<{ handle: string; updatedAt: string }>;
  opportunities: Array<{ slug: string; updatedAt: string }>;
  articles: Array<{ slug: string; updatedAt: string }>;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

interface Envelope<T> {
  data: T;
  meta?: { total?: number; page?: number; limit?: number; pageSize?: number };
}

/** `null` means "not found" (404, or a refused link). Any other failure throws, so Next shows the error page. */
export async function getPublic<T>(
  path: string,
  opts: { revalidate?: number | false } = {},
): Promise<Envelope<T> | null> {
  const res = await fetch(`${apiBaseUrl().replace(/\/$/, '')}/api/v1${path}`, {
    headers: { Accept: 'application/json' },
    ...(opts.revalidate === false ? { cache: 'no-store' as const } : { next: { revalidate: opts.revalidate ?? 60 } }),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
  return (await res.json()) as Envelope<T>;
}

/** For optional page sections (landing): a failing API hides the section instead of breaking the page. */
export async function tryPublic<T>(path: string): Promise<Envelope<T> | null> {
  try {
    return await getPublic<T>(path);
  } catch {
    return null;
  }
}

export const pagedOf = <T>(env: Envelope<T[]> | null): Paged<T> => ({
  items: env?.data ?? [],
  total: env?.meta?.total ?? env?.data.length ?? 0,
  page: env?.meta?.page ?? 1,
  pageSize: env?.meta?.limit ?? env?.meta?.pageSize ?? 20,
});

const enc = encodeURIComponent;
export const q = (params: Record<string, string | number | undefined>): string => {
  const s = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${enc(k)}=${enc(String(v))}`)
    .join('&');
  return s ? `?${s}` : '';
};

export const api = {
  pro: () =>
    tryPublic<{ priceLabel: string; priceMinor: number; currency: string }>('/public-web/pro'),
  creatives: (limit = 8) => tryPublic<FeaturedCreative[]>(`/public-web/creatives${q({ limit })}`),
  opportunities: (params: { page?: number; limit?: number; type?: string } = {}) =>
    getPublic<PublicOpportunityCard[]>(`/public-web/opportunities${q(params)}`),
  opportunity: (slug: string) => getPublic<PublicOpportunity>(`/public-web/opportunities/${enc(slug)}`),
  articles: (params: { page?: number; limit?: number; tag?: string } = {}) =>
    getPublic<ArticleCard[]>(`/articles${q(params)}`),
  article: (slug: string) => getPublic<Article>(`/articles/${enc(slug)}`),
  categories: () => tryPublic<Array<{ tag: string; count: number }>>('/public-web/article-categories'),
  profile: (handle: string) => getPublic<PublicProfile>(`/creatives/${enc(handle)}`),
  projects: (handle: string) => getPublic<ProjectCard[]>(`/creatives/${enc(handle)}/projects`),
  project: (handle: string, id: string) =>
    getPublic<Project>(`/creatives/${enc(handle)}/projects/${enc(id)}`),
  // Optional sections: a section the visitor may not see simply yields nothing.
  experience: (handle: string) =>
    tryPublic<Schemas['ExperienceDto'][]>(`/creatives/${enc(handle)}/experience`),
  services: (handle: string) =>
    tryPublic<Schemas['ServiceDto'][]>(`/creatives/${enc(handle)}/services`),
  sharedCv: (handle: string, token: string) =>
    getPublic<SharedCv>(`/public-web/cv/${enc(handle)}/${enc(token)}`, { revalidate: false }),
  legal: (type: 'TERMS' | 'PRIVACY') => getPublic<LegalDocument>(`/legal/${type}`, { revalidate: 300 }),
  sitemap: () => getPublic<Sitemap>('/public-web/sitemap', { revalidate: 300 }),
};
