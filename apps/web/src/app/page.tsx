import Link from 'next/link';
import { ArticleCardView, CreativeCard, OpportunityCardView } from '@/components/cards';
import { JoinCta } from '@/components/join-cta';
import { api, tryPublic, type ArticleCard, type PublicOpportunityCard } from '@/lib/api';
import { jsonLd, organizationLd, pageMetadata } from '@/lib/seo';
import { storeLinks } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Atarah — Create · Connect · Grow',
  description:
    'Atarah is the creative operating layer for Kenyan creatives: a portfolio that earns trust, opportunities worth applying for, mentors and a community.',
  path: '/',
});

const PILLARS = [
  {
    title: 'Create',
    body: 'Build one creative identity: a portfolio, a Creative Passport and a shareable CV or press kit that always shows your latest work.',
  },
  {
    title: 'Connect',
    body: 'Find collaborators, mentors and a community across Kenya, and let clients discover and contact you.',
  },
  {
    title: 'Grow',
    body: 'Apply for funding, jobs and competitions, learn new skills and track your growth as a professional.',
  },
];

const STEPS = [
  { title: 'Join', body: 'Create your account and choose your Atarah username.' },
  {
    title: 'Build your Passport',
    body: 'Add your discipline, skills and projects, and decide what the public can see.',
  },
  {
    title: 'Share and apply',
    body: 'Share your profile or CV with a link, save opportunities and apply on the provider’s site.',
  },
];

export default async function LandingPage() {
  const [creatives, opps, articles, pro] = await Promise.all([
    api.creatives(4),
    tryPublic<PublicOpportunityCard[]>('/public-web/opportunities?limit=3'),
    tryPublic<ArticleCard[]>('/articles?limit=3'),
    api.pro(),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(organizationLd()) }}
      />
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">Create · Connect · Grow</p>
          <h1>One creative identity. Many connected possibilities.</h1>
          <p className="lede">
            Atarah brings Kenyan creatives together: a portfolio that earns trust, opportunities
            worth applying for, mentors who open doors, and a community that grows with you.
          </p>
          <JoinCta links={storeLinks()} />
        </div>
      </section>

      <section className="section" aria-labelledby="pillars">
        <div className="wrap">
          <h2 id="pillars">What Atarah gives you</h2>
          <div className="pillars">
            {PILLARS.map((p) => (
              <div className="card" key={p.title}>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="how">
        <div className="wrap">
          <h2 id="how">How it works</h2>
          <ol className="steps">
            {STEPS.map((s) => (
              <li key={s.title}>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {creatives?.data.length ? (
        <section className="section" aria-labelledby="creatives">
          <div className="wrap">
            <h2 id="creatives">Featured creatives</h2>
            <ul className="grid">
              {creatives.data.map((c) => (
                <CreativeCard key={c.handle} c={c} />
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {opps?.data.length ? (
        <section className="section" aria-labelledby="opps">
          <div className="wrap">
            <div className="section-head">
              <h2 id="opps">Featured opportunities</h2>
              <Link href="/opportunities">See all opportunities</Link>
            </div>
            <ul className="grid">
              {opps.data.map((o) => (
                <OpportunityCardView key={o.id} o={o} />
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {articles?.data.length ? (
        <section className="section" aria-labelledby="articles">
          <div className="wrap">
            <div className="section-head">
              <h2 id="articles">Latest articles</h2>
              <Link href="/articles">Read more</Link>
            </div>
            <ul className="grid">
              {articles.data.map((a) => (
                <ArticleCardView key={a.id} a={a} />
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="section" id="pro" aria-labelledby="pro-h">
        <div className="wrap">
          <div className="pro-band">
            <h2 id="pro-h">Atarah Pro</h2>
            <p>
              Atarah is free to join. Pro adds more for creatives who are growing a practice
              {pro ? ` for ${pro.data.priceLabel}` : ''}. Cancel anytime.
            </p>
            <Link className="btn btn-secondary" href="/join">
              Join free, upgrade later
            </Link>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="join-h">
        <div className="wrap">
          <h2 id="join-h">Ready to start?</h2>
          <JoinCta links={storeLinks()} />
        </div>
      </section>
    </>
  );
}
