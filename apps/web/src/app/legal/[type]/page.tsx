import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { api } from '@/lib/api';
import { COOKIE_NOTICE_BODY, COOKIE_NOTICE_TITLE } from '@/lib/cookie-notice';
import { pageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ type: string }> };

const TITLES: Record<string, string> = {
  terms: 'Terms of service',
  privacy: 'Privacy notice',
  cookies: COOKIE_NOTICE_TITLE,
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { type } = await params;
  const title = TITLES[type];
  if (!title) return { title: 'Not found', robots: { index: false } };
  return pageMetadata({
    title,
    description: `${title} for Atarah, a Luxaion Creatives product.`,
    path: `/legal/${type}`,
  });
}

export default async function LegalPage({ params }: Props) {
  const { type } = await params;
  if (!(type in TITLES)) notFound();

  let title = TITLES[type]!;
  let body: string;
  let isDraft: boolean;
  let version: string | null = null;
  if (type === 'cookies') {
    body = COOKIE_NOTICE_BODY;
    isDraft = true;
  } else {
    const doc = await api.legal(type === 'terms' ? 'TERMS' : 'PRIVACY');
    if (!doc) notFound();
    ({ body, isDraft, version } = { body: doc.data.body, isDraft: doc.data.isDraft, version: doc.data.version });
    title = doc.data.title.startsWith('DRAFT') ? TITLES[type]! : doc.data.title;
  }

  return (
    <div className="wrap narrow" style={{ paddingTop: 32 }}>
      <h1>{title}</h1>
      {isDraft ? (
        <p className="draft-banner" role="note">
          DRAFT — pending legal review. This text is a placeholder and is not yet in force.
        </p>
      ) : null}
      {version ? <p className="meta">Version {version}</p> : null}
      <div className="legal-body">{body}</div>
    </div>
  );
}
