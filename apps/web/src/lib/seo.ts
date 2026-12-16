import type { Metadata } from 'next';
import { siteUrl } from './site';

/** Serialises structured data for a `<script type="application/ld+json">`; `<` is escaped so content cannot close the tag. */
export const jsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c');

export const abs = (path: string): string => `${siteUrl().replace(/\/$/, '')}${path}`;

/** First `max` characters, cut at a word boundary, for meta descriptions. */
export function clip(text: string | null | undefined, max = 155): string {
  const t = (text ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

interface PageMeta {
  title: string;
  description: string;
  path: string;
  image?: string | null;
  type?: 'website' | 'article' | 'profile';
  noindex?: boolean;
  publishedTime?: string;
}

/** Canonical URL, Open Graph and Twitter tags for one page. */
export function pageMetadata(p: PageMeta): Metadata {
  const images = p.image ? [{ url: p.image }] : undefined;
  return {
    title: p.title,
    description: p.description,
    alternates: { canonical: abs(p.path) },
    robots: p.noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      title: p.title,
      description: p.description,
      url: abs(p.path),
      type: p.type ?? 'website',
      ...(images ? { images } : {}),
      ...(p.publishedTime ? { publishedTime: p.publishedTime } : {}),
    },
    twitter: { card: images ? 'summary_large_image' : 'summary', title: p.title, description: p.description },
  };
}

export const organizationLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Atarah',
  legalName: 'Luxaion Creatives',
  url: abs('/'),
  logo: abs('/brand/atarah-symbol-color.svg'),
});
