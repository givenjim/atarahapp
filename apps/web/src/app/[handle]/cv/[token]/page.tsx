import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Img } from '@/components/img';
import { api } from '@/lib/api';
import { humanise } from '@/lib/format';
import { isProfileHandle } from '@/lib/reserved';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ handle: string; token: string }> };

/** Shared links are private by design: never indexed, never cached, no referrer sent. */
export const metadata: Metadata = {
  title: 'Shared CV',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
};

export default async function SharedCvPage({ params }: Props) {
  const { handle: raw, token } = await params;
  const handle = raw.toLowerCase();
  if (!isProfileHandle(handle)) notFound();
  const res = await api.sharedCv(handle, token);
  if (!res) notFound();
  const d = res.data;

  return (
    <article className="wrap narrow" style={{ paddingTop: 32 }}>
      <p className="eyebrow">{d.formatLabel}</p>
      <div className="person">
        {d.avatarDataUri ? (
          <Img className="avatar avatar-lg" src={d.avatarDataUri} alt="" width={112} height={112} />
        ) : null}
        <div>
          <h1 style={{ marginBottom: 4 }}>{d.displayName}</h1>
          <p className="meta" style={{ margin: 0 }}>
            {[d.discipline, d.location, d.identityVerified ? 'Verified Creative' : null].filter(Boolean).join(' · ')}
          </p>
          {d.headline ? <p style={{ margin: '8px 0 0' }}>{d.headline}</p> : null}
        </div>
      </div>
      {d.openToCommissions ? <p className="chip chip-ok" style={{ marginTop: 12 }}>Open to commissions</p> : null}

      {d.bio ? (
        <section className="section">
          <h2>About</h2>
          <p>{d.bio}</p>
        </section>
      ) : null}

      {d.projects?.length ? (
        <section className="section">
          <h2>Selected work</h2>
          <ul className="plain-list">
            {d.projects.map((p, i) => (
              <li key={i}>
                <strong>{p.title}</strong>
                <span className="meta">
                  {' '}
                  · {humanise(p.category)}
                  {p.year ? ` · ${p.year}` : ''}
                  {p.role ? ` · ${p.role}` : ''}
                </span>
                {p.description ? <p>{p.description}</p> : null}
                {p.outcome ? <p className="meta">Outcome: {p.outcome}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {d.experience?.length ? (
        <section className="section">
          <h2>Experience</h2>
          <ul className="plain-list">
            {d.experience.map((e, i) => (
              <li key={i}>
                <strong>{e.title}</strong>, {e.organisation} ·{' '}
                <span className="meta">
                  {e.start.slice(0, 7)} – {e.current ? 'present' : (e.end ?? '').slice(0, 7)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {d.achievements?.length ? (
        <section className="section">
          <h2>Achievements</h2>
          <ul className="plain-list">
            {d.achievements.map((a, i) => (
              <li key={i}>
                <strong>{a.title}</strong>
                {a.issuer ? `, ${a.issuer}` : ''}
                {a.year ? ` (${a.year})` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {d.skills?.length ? (
        <section className="section">
          <h2>Skills</h2>
          <ul className="chips">
            {d.skills.map((s) => (
              <li className="chip" key={s.name}>
                {s.name}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {d.services?.length ? (
        <section className="section">
          <h2>Services</h2>
          <ul className="plain-list">
            {d.services.map((s, i) => (
              <li key={i}>
                <strong>{s.title}</strong>
                {s.price ? ` · ${s.price}` : ''}
                {s.description ? <p>{s.description}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {d.links?.length ? (
        <section className="section">
          <h2>Links</h2>
          <ul className="plain-list">
            {d.links.map((l) => (
              <li key={l.url}>
                <a href={l.url} rel="noopener noreferrer nofollow ugc">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {d.contact ? (
        <section className="section">
          <h2>Contact</h2>
          <p>
            {d.contact.email ? <a href={`mailto:${d.contact.email}`}>{d.contact.email}</a> : null}
            {d.contact.email && d.contact.phone ? ' · ' : ''}
            {d.contact.phone ?? ''}
          </p>
        </section>
      ) : null}

      <p className="meta" style={{ marginTop: 32 }}>
        Shared with you from Atarah. The owner can turn this link off at any time.
      </p>
    </article>
  );
}
