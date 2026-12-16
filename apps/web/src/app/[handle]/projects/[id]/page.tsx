import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Img } from '@/components/img';
import { api } from '@/lib/api';
import { humanise } from '@/lib/format';
import { isProfileHandle } from '@/lib/reserved';
import { abs, clip, jsonLd, pageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ handle: string; id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function load({ handle: raw, id }: { handle: string; id: string }) {
  const handle = raw.toLowerCase();
  if (!isProfileHandle(handle) || !UUID.test(id)) return null;
  const [project, profile] = await Promise.all([api.project(handle, id), api.profile(handle)]);
  return project && profile ? { handle, project: project.data, profile: profile.data } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await load(await params);
  if (!f) return { title: 'Project not found', robots: { index: false } };
  return pageMetadata({
    title: `${f.project.title} by ${f.profile.displayName}`,
    description: clip(f.project.description ?? `A ${humanise(f.project.category).toLowerCase()} project by ${f.profile.displayName}.`),
    path: `/${f.handle}/projects/${f.project.id}`,
    image: f.project.coverUrl,
  });
}

export default async function ProjectPage({ params }: Props) {
  const f = await load(await params);
  if (!f) notFound();
  const { handle, project: pr, profile } = f;
  const images = pr.media.filter((m) => m.kind === 'IMAGE' && m.status === 'READY' && (m.url || m.thumbnailUrl));
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: pr.title,
    url: abs(`/${handle}/projects/${pr.id}`),
    author: { '@type': 'Person', name: profile.displayName, url: abs(`/${handle}`) },
    ...(pr.description ? { description: pr.description } : {}),
    ...(pr.coverUrl ? { image: pr.coverUrl } : {}),
    ...(pr.projectDate ? { dateCreated: pr.projectDate } : {}),
  };

  return (
    <div className="wrap narrow">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href={`/${handle}`}>← {profile.displayName}</Link>
      </nav>
      <h1 style={{ marginTop: 16 }}>{pr.title}</h1>
      <p className="meta">
        {humanise(pr.category)}
        {pr.role ? ` · ${pr.role}` : ''}
        {pr.client ? ` · ${pr.client}` : ''}
        {pr.projectDate ? ` · ${pr.projectDate.slice(0, 4)}` : ''}
      </p>
      {pr.description ? <p>{pr.description}</p> : null}
      {pr.outcome ? (
        <>
          <h2>Outcome</h2>
          <p>{pr.outcome}</p>
        </>
      ) : null}
      {images.length ? (
        <ul className="grid" style={{ margin: '24px 0' }}>
          {images.map((m) => (
            <li key={m.id}>
              <figure style={{ margin: 0 }}>
                <Img src={(m.thumbnailUrl ?? m.url)!} alt={m.caption ?? `${pr.title} image`} width={m.width ?? 600} height={m.height ?? 400} />
                {m.caption ? <figcaption className="meta">{m.caption}</figcaption> : null}
              </figure>
            </li>
          ))}
        </ul>
      ) : null}
      {pr.skills.length ? (
        <ul className="chips">
          {pr.skills.map((s) => (
            <li className="chip" key={s.id}>
              {s.name}
            </li>
          ))}
        </ul>
      ) : null}
      {pr.links.length ? (
        <>
          <h2>Links</h2>
          <ul className="plain-list">
            {pr.links.map((l) => (
              <li key={l.id}>
                <a href={l.url} rel="noopener noreferrer nofollow ugc">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
