import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Avatar, Img } from '@/components/img';
import { api } from '@/lib/api';
import { formatDate, humanise } from '@/lib/format';
import { isProfileHandle } from '@/lib/reserved';
import { abs, clip, jsonLd, pageMetadata } from '@/lib/seo';
import { storeLinks } from '@/lib/site';
import { JoinCta } from '@/components/join-cta';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ handle: string }> };

async function load(raw: string) {
  const handle = raw.toLowerCase();
  if (!isProfileHandle(handle)) return null;
  const profile = await api.profile(handle);
  return profile ? { handle, p: profile.data } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).handle);
  if (!found) return { title: 'Creative not found', robots: { index: false } };
  const { p, handle } = found;
  const desc = clip(
    p.bio ?? p.headline ?? `${p.displayName} is a creative on Atarah${p.discipline ? ` (${p.discipline.name})` : ''}.`,
  );
  return pageMetadata({
    title: `${p.displayName} (@${handle})`,
    description: desc,
    path: `/${handle}`,
    type: 'profile',
    // The OG image is generated per profile by ./opengraph-image.tsx; Next adds it automatically.
  });
}

export default async function ProfilePage({ params }: Props) {
  const found = await load((await params).handle);
  if (!found) notFound();
  const { p, handle } = found;
  const [projects, experience, services] = await Promise.all([
    p.portfolioCount ? api.projects(handle).catch(() => null) : null,
    p.visibleSections.includes('EXPERIENCE') ? api.experience(handle) : null,
    p.visibleSections.includes('SERVICES') ? api.services(handle) : null,
  ]);

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person',
      name: p.displayName,
      url: abs(`/${handle}`),
      alternateName: `@${handle}`,
      ...(p.headline ? { description: p.headline } : {}),
      ...(p.avatarUrl ? { image: p.avatarUrl } : {}),
      ...(p.discipline ? { jobTitle: p.discipline.name } : {}),
      ...(p.links?.length ? { sameAs: p.links.map((l) => l.url) } : {}),
    },
  };

  return (
    <div className="wrap narrow" style={{ paddingTop: 32 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <div className="person">
        <Avatar url={p.avatarUrl} name={p.displayName} large />
        <div>
          <h1 style={{ marginBottom: 4 }}>{p.displayName}</h1>
          <p className="meta" style={{ margin: 0 }}>
            @{handle}
            {p.verified ? ' · Verified Creative' : ''}
          </p>
          {p.headline ? <p style={{ margin: '8px 0 0' }}>{p.headline}</p> : null}
        </div>
      </div>

      <ul className="chips" style={{ marginTop: 16 }}>
        {p.discipline ? <li className="chip">{p.discipline.name}</li> : null}
        {p.specialisations.map((s) => (
          <li className="chip" key={s.id}>
            {s.name}
          </li>
        ))}
        {p.openToCommissions ? <li className="chip chip-ok">Open to commissions</li> : null}
      </ul>

      {p.bio ? (
        <section className="section" aria-labelledby="about">
          <h2 id="about">About</h2>
          <p>{p.bio}</p>
        </section>
      ) : null}

      {p.location ? (
        <p className="meta">
          {[p.location.town, p.location.countyName, p.location.countryName].filter(Boolean).join(', ')}
        </p>
      ) : null}

      {p.skills?.length ? (
        <section className="section" aria-labelledby="skills">
          <h2 id="skills">Skills</h2>
          <ul className="chips">
            {p.skills.map((s) => (
              <li className="chip" key={s.id}>
                {s.name}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {projects?.data.length ? (
        <section className="section" aria-labelledby="work">
          <h2 id="work">Projects</h2>
          <ul className="grid">
            {projects.data.map((pr) => (
              <li className="card" key={pr.id}>
                {pr.coverUrl ? (
                  <Img className="hero-img" src={pr.coverUrl} alt="" width={480} height={270} />
                ) : null}
                <h3>
                  <Link href={`/${handle}/projects/${pr.id}`}>{pr.title}</Link>
                </h3>
                <p className="meta">
                  {humanise(pr.category)}
                  {pr.projectDate ? ` · ${pr.projectDate.slice(0, 4)}` : ''}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {experience?.data.length ? (
        <section className="section" aria-labelledby="exp">
          <h2 id="exp">Experience</h2>
          <ul className="plain-list">
            {experience.data.map((e) => (
              <li key={e.id}>
                <strong>{e.title}</strong>, {e.organisation} ·{' '}
                <span className="meta">
                  {formatDate(e.startDate)} – {e.current ? 'present' : e.endDate ? formatDate(e.endDate) : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {services?.data.length ? (
        <section className="section" aria-labelledby="svc">
          <h2 id="svc">Services</h2>
          <ul className="plain-list">
            {services.data.map((s) => (
              <li key={s.id}>
                <strong>{s.title}</strong>
                {s.description ? ` — ${s.description}` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {p.links?.length ? (
        <section className="section" aria-labelledby="links">
          <h2 id="links">Links</h2>
          <ul className="plain-list">
            {p.links.map((l) => (
              <li key={l.id}>
                <a href={l.url} rel="noopener noreferrer nofollow ugc">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {p.contact && (p.contact.email || p.contact.phone) ? (
        <section className="section" aria-labelledby="contact">
          <h2 id="contact">Contact</h2>
          <p>
            {p.contact.email ? <a href={`mailto:${p.contact.email}`}>{p.contact.email}</a> : null}
            {p.contact.email && p.contact.phone ? ' · ' : ''}
            {p.contact.phone ?? ''}
          </p>
        </section>
      ) : null}

      <section className="section" aria-labelledby="connect">
        <div className="card">
          <h2 id="connect">Connect with {p.displayName.split(' ')[0]} on Atarah</h2>
          <p>Join Atarah to connect, message and collaborate. Opens in the app when it is installed.</p>
          <JoinCta links={storeLinks()} />
        </div>
      </section>
    </div>
  );
}
