import Link from 'next/link';
import type { ArticleCard, FeaturedCreative, PublicOpportunityCard } from '@/lib/api';
import { formatDate, humanise } from '@/lib/format';
import { Avatar, Img } from './img';

export function CreativeCard({ c }: { c: FeaturedCreative }) {
  return (
    <li className="card">
      <div className="person">
        <Avatar url={c.avatarUrl} name={c.displayName} />
        <div>
          <h3>
            <Link href={`/${c.handle}`}>{c.displayName}</Link>
          </h3>
          <p className="meta">@{c.handle}</p>
        </div>
      </div>
      {c.discipline ? <span className="chip">{c.discipline}</span> : null}
      {c.headline ? <p>{c.headline}</p> : null}
    </li>
  );
}

export function OpportunityCardView({ o }: { o: PublicOpportunityCard }) {
  return (
    <li className="card">
      <ul className="chips">
        <li className="chip">{humanise(o.type)}</li>
        {o.urgency ? (
          <li className={`chip ${o.urgency === 'URGENT' ? 'chip-urgent' : 'chip-soon'}`}>
            {o.daysLeft !== null ? `${o.daysLeft} days left` : 'Closing soon'}
          </li>
        ) : null}
      </ul>
      <h3>
        <Link href={`/opportunities/${o.slug}`}>{o.title}</Link>
      </h3>
      <p className="meta">
        {o.provider.name}
        {o.locationLabel ? ` · ${o.locationLabel}` : ''}
      </p>
      <p>{o.summary}</p>
      <p className="meta">
        {o.valueLabel ? `${o.valueLabel} · ` : ''}
        {o.deadlineAt ? `Deadline ${formatDate(o.deadlineAt)}` : 'Rolling deadline'}
      </p>
    </li>
  );
}

export function ArticleCardView({ a }: { a: ArticleCard }) {
  return (
    <li className="card">
      {a.heroUrl ? (
        <Img className="hero-img" src={a.heroUrl} alt="" width={600} height={338} />
      ) : null}
      <p className="meta">
        {formatDate(a.publishedAt)} · {a.readMinutes} min read
      </p>
      <h3>
        <Link href={`/articles/${a.slug}`}>{a.title}</Link>
      </h3>
      <p>{a.summary}</p>
    </li>
  );
}
