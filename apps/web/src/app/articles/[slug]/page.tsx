import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JoinCta } from '@/components/join-cta';
import { Img } from '@/components/img';
import { api } from '@/lib/api';
import { formatDate, humanise } from '@/lib/format';
import { abs, clip, jsonLd, pageMetadata } from '@/lib/seo';
import { storeLinks } from '@/lib/site';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

const load = async (slug: string) => (await api.article(slug.toLowerCase()))?.data ?? null;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await load((await params).slug);
  if (!a) return { title: 'Article not found', robots: { index: false } };
  return pageMetadata({
    title: a.title,
    description: clip(a.summary),
    path: `/articles/${a.slug}`,
    image: a.heroUrl,
    type: 'article',
    publishedTime: a.publishedAt,
  });
}

export default async function ArticlePage({ params }: Props) {
  const a = await load((await params).slug);
  if (!a) notFound();

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title.slice(0, 110),
    description: a.summary,
    datePublished: a.publishedAt,
    mainEntityOfPage: abs(`/articles/${a.slug}`),
    author: { '@type': 'Person', name: a.authorName },
    publisher: { '@type': 'Organization', name: 'Atarah', logo: { '@type': 'ImageObject', url: abs('/brand/atarah-symbol-color.svg') } },
    ...(a.heroUrl ? { image: [a.heroUrl] } : {}),
    ...(a.tags.length ? { keywords: a.tags.join(', ') } : {}),
    ...(a.sourceLabel ? { isBasedOn: a.sourceLabel } : {}),
  };

  return (
    <article className="wrap narrow" style={{ paddingTop: 24 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/articles">← All articles</Link>
      </nav>
      <h1 style={{ marginTop: 16 }}>{a.title}</h1>
      <p className="meta">
        By {a.authorName} · <time dateTime={a.publishedAt}>{formatDate(a.publishedAt)}</time> · {a.readMinutes} min read
        {a.sourceLabel ? ` · Source: ${a.sourceLabel}` : ''}
      </p>
      {a.tags.length ? (
        <ul className="chips">
          {a.tags.map((t) => (
            <li key={t}>
              <Link className="chip" href={`/articles?tag=${encodeURIComponent(t)}`}>
                {humanise(t)}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {a.heroUrl ? <Img className="hero-img" src={a.heroUrl} alt="" width={1200} height={675} fetchPriority="high" loading="eager" /> : null}
      <div className="prose">
        <p className="lede">{a.summary}</p>
        {a.blocks.map((b, i) => {
          switch (b.type) {
            case 'heading':
              return <h2 key={i}>{b.text}</h2>;
            case 'quote':
              return (
                <blockquote key={i}>
                  <p>{b.text}</p>
                  {b.attribution ? <footer className="meta">— {b.attribution}</footer> : null}
                </blockquote>
              );
            case 'callout':
              return (
                <aside key={i} className="callout">
                  {b.title ? <strong>{b.title}</strong> : null}
                  <p style={{ margin: 0 }}>{b.text}</p>
                </aside>
              );
            case 'image':
              return b.imageUrl ? (
                <figure key={i}>
                  <Img src={b.imageUrl} alt={b.caption ?? ''} width={1200} height={675} />
                  {b.caption ? <figcaption>{b.caption}</figcaption> : null}
                </figure>
              ) : null;
            default:
              return <p key={i}>{b.text}</p>;
          }
        })}
      </div>
      <section className="section" aria-labelledby="save">
        <div className="card">
          <h2 id="save">Save articles and follow what matters to you</h2>
          <p>Join Atarah to keep a reading list alongside your portfolio and opportunities.</p>
          <JoinCta links={storeLinks()} />
        </div>
      </section>
    </article>
  );
}
