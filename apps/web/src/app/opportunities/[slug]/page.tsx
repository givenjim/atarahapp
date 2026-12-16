import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JoinCta } from '@/components/join-cta';
import { api } from '@/lib/api';
import { formatDate, humanise } from '@/lib/format';
import { abs, clip, jsonLd, pageMetadata } from '@/lib/seo';
import { storeLinks } from '@/lib/site';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

const load = async (slug: string) => (await api.opportunity(slug.toLowerCase()))?.data ?? null;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const o = await load((await params).slug);
  if (!o) return { title: 'Opportunity not found', robots: { index: false } };
  return pageMetadata({
    title: `${o.title} · ${o.provider.name}`,
    description: clip(o.summary),
    path: `/opportunities/${o.slug}`,
    noindex: o.closed,
  });
}

export default async function OpportunityPage({ params }: Props) {
  const o = await load((await params).slug);
  if (!o) notFound();

  const isJob = o.type === 'JOB' || o.type === 'INTERNSHIP';
  const ld = isJob
    ? {
        '@context': 'https://schema.org',
        '@type': 'JobPosting',
        title: o.title,
        description: o.about || o.summary,
        datePosted: o.publishedAt ?? o.updatedAt,
        ...(o.deadlineAt ? { validThrough: o.deadlineAt } : {}),
        hiringOrganization: { '@type': 'Organization', name: o.provider.name },
        jobLocation: {
          '@type': 'Place',
          address: { '@type': 'PostalAddress', addressCountry: 'KE', addressLocality: o.locationLabel ?? 'Kenya' },
        },
        url: abs(`/opportunities/${o.slug}`),
      }
    : {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: o.title,
        description: o.summary,
        url: abs(`/opportunities/${o.slug}`),
      };

  return (
    <div className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/opportunities">← All opportunities</Link>
      </nav>
      <div className="detail">
        <article>
          <ul className="chips">
            <li className="chip">{humanise(o.type)}</li>
            {o.closed ? <li className="chip chip-urgent">Closed</li> : null}
            {!o.closed && o.urgency ? (
              <li className={`chip ${o.urgency === 'URGENT' ? 'chip-urgent' : 'chip-soon'}`}>
                {o.daysLeft !== null ? `${o.daysLeft} days left` : 'Closing soon'}
              </li>
            ) : null}
          </ul>
          <h1>{o.title}</h1>
          <p className="lede">{o.summary}</p>
          {o.about ? (
            <>
              <h2>About</h2>
              <p style={{ whiteSpace: 'pre-wrap' }}>{o.about}</p>
            </>
          ) : null}
          {o.requirements.length ? (
            <>
              <h2>Requirements</h2>
              <ul className="plain-list">
                {o.requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </>
          ) : null}
          {o.benefits.length ? (
            <>
              <h2>Benefits</h2>
              <ul className="plain-list">
                {o.benefits.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </>
          ) : null}
        </article>

        <aside className="card aside-card" aria-label="Key facts and actions">
          <dl className="kv">
            <dt>Provider</dt>
            <dd>
              {o.provider.name}
              {o.provider.verified ? ' (verified)' : ''}
            </dd>
            {o.valueLabel ? (
              <>
                <dt>Value</dt>
                <dd>{o.valueLabel}</dd>
              </>
            ) : null}
            <dt>Deadline</dt>
            <dd>{o.deadlineAt ? formatDate(o.deadlineAt) : 'Rolling'}</dd>
            {o.locationLabel ? (
              <>
                <dt>Where</dt>
                <dd>{o.locationLabel}</dd>
              </>
            ) : null}
            <dt>Work mode</dt>
            <dd>{humanise(o.workMode)}</dd>
          </dl>
          {!o.closed && o.applicationUrl ? (
            <>
              <a className="btn btn-primary" href={o.applicationUrl} rel="noopener noreferrer nofollow">
                Apply on {o.applicationDomain ?? 'the provider’s site'}
              </a>
              <p className="meta" style={{ marginTop: 8 }}>
                You leave Atarah to apply. Atarah does not process this application.
              </p>
            </>
          ) : null}
          <h2 style={{ fontSize: '1.05rem', marginTop: 16 }}>Save it in the app</h2>
          <p className="meta">Save this opportunity, check your profile against it and track your application.</p>
          <p>
            <a className="btn btn-secondary btn-small" href={`atarah://app/opportunities/${o.id}`}>
              Open in the app
            </a>
          </p>
          <JoinCta links={storeLinks()} />
        </aside>
      </div>
    </div>
  );
}
