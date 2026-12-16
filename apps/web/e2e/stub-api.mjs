// Stub of the PUBLIC API for the web e2e run (test fixture only: nothing here ships in the app).
// It answers the endpoints the public pages read, in the API's envelope shape, so the e2e run needs no database.
import { createServer } from 'node:http';

const PORT = Number(process.env.STUB_API_PORT ?? 3390);
const NOW = new Date('2026-12-01T09:00:00Z');
const inDays = (d) => new Date(NOW.getTime() + d * 86_400_000).toISOString();

const creative = {
  handle: 'nia_wairimu',
  displayName: 'Nia Wairimu',
  headline: 'Documentary photographer',
  discipline: 'Photography',
  avatarUrl: null,
  updatedAt: NOW.toISOString(),
};

const profile = {
  handle: 'nia_wairimu',
  displayName: 'Nia Wairimu',
  avatarUrl: null,
  headline: 'Documentary photographer',
  verified: true,
  discipline: { id: 'd1', name: 'Photography', icon: 'camera' },
  specialisations: [{ id: 's1', slug: 'portraits', name: 'Portraits' }],
  openToCommissions: true,
  memberSince: '2026-01-01T00:00:00Z',
  relation: 'ANONYMOUS',
  connection: null,
  bio: 'I photograph people and places across Nairobi.',
  location: null, // LOCATION is MEMBERS-only by default
  skills: [{ id: 'k1', slug: 'lighting', name: 'Lighting' }],
  links: [{ id: 'l1', label: 'Portfolio site', url: 'https://example.org/nia' }],
  contact: null, // CONTACT is PRIVATE by default
  portfolioCount: 1,
  serviceCount: null,
  visibleSections: ['BIO', 'PORTFOLIO', 'SKILLS', 'LINKS'],
  lockedSections: ['LOCATION', 'EXPERIENCE', 'SERVICES', 'CONTACT'],
  connectionCount: null,
  shareUrl: 'https://atarah.app/nia_wairimu',
};

const PROJECT_ID = '11111111-1111-4111-8111-111111111111';
const projectCard = {
  id: PROJECT_ID,
  title: 'Market Light',
  role: 'Photographer',
  category: 'PHOTOGRAPHY',
  projectDate: '2025-06-01',
  featured: true,
  status: 'PUBLISHED',
  visibility: 'PUBLIC',
  coverUrl: null,
  mediaCount: 0,
  hidden: false,
  updatedAt: NOW.toISOString(),
};
const project = {
  ...projectCard,
  client: null,
  description: 'A series on Nairobi markets at first light.',
  outcome: null,
  discipline: null,
  skills: [],
  media: [],
  links: [],
  collaborators: [],
  hiddenReason: null,
  publishedAt: NOW.toISOString(),
};

const opportunity = {
  id: '22222222-2222-4222-8222-222222222222',
  slug: 'film-fund-2027',
  type: 'FUNDING',
  title: 'Film Fund 2027',
  summary: 'Grants for short films by Kenyan directors.',
  trust: 'VERIFIED',
  provider: { id: 'p1', name: 'Kenya Film Commission', type: 'ORGANISATION', verified: true, logoUrl: null, website: null },
  valueLabel: 'KES 500,000',
  deadlineAt: inDays(20),
  daysLeft: 20,
  urgency: null,
  workMode: 'REMOTE',
  locationLabel: 'Remote',
  featured: true,
  closed: false,
  about: 'Open to directors with a short film in development.',
  requirements: ['Kenyan citizen', 'A script or treatment'],
  benefits: ['Funding', 'Mentorship'],
  applicationMethod: 'EXTERNAL_WEBSITE',
  applicationUrl: 'https://example.org/apply',
  applicationDomain: 'example.org',
  publishedAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
  shareUrl: 'https://atarah.app/opportunities/film-fund-2027',
};
const { closed: _c, about: _a, requirements: _r, benefits: _b, applicationMethod: _m, applicationUrl: _u, applicationDomain: _d, publishedAt: _p, updatedAt: _up, shareUrl: _s, ...opportunityCard } = opportunity;

const article = {
  id: '33333333-3333-4333-8333-333333333333',
  slug: 'pricing-your-work',
  title: 'Pricing your creative work',
  summary: 'A practical guide to quoting for commissions.',
  source: 'ATARAH',
  sourceLabel: null,
  authorName: 'Atarah Editorial',
  readMinutes: 4,
  publishedAt: '2026-11-20T08:00:00Z',
  heroUrl: null,
  tags: ['business', 'freelance'],
};
const articleFull = {
  ...article,
  blocks: [
    { type: 'heading', text: 'Start with your costs' },
    { type: 'paragraph', text: 'List your time, tools and travel before you quote.' },
  ],
  saved: false,
  shareUrl: 'https://atarah.app/articles/pricing-your-work',
};

const cv = {
  format: 'CV',
  formatLabel: 'Creative CV',
  handle: 'nia_wairimu',
  displayName: 'Nia Wairimu',
  headline: 'Documentary photographer',
  discipline: 'Photography',
  identityVerified: true,
  avatarDataUri: null,
  openToCommissions: true,
  bio: 'I photograph people and places across Nairobi.',
  location: null,
  skills: [{ name: 'Lighting', level: null, verified: false }],
  projects: [
    { title: 'Market Light', role: 'Photographer', client: null, year: 2025, category: 'PHOTOGRAPHY', description: 'A series on Nairobi markets.', outcome: null, skills: [], links: [] },
  ],
  experience: null,
  achievements: null,
  services: null,
  links: null,
  contact: null,
  included: ['BIO', 'PORTFOLIO', 'SKILLS'],
  withheld: [],
};

const CV_TOKEN = 'valid_token_valid_token_valid_token_0123456789a';

const legal = (type) => ({
  type,
  version: '0.0-draft',
  title: `DRAFT — pending legal review — ${type === 'TERMS' ? 'Terms of service' : 'Privacy notice'}`,
  body: 'Placeholder text for review.',
  isDraft: true,
});

const ok = (data, meta) => ({ data, ...(meta ? { meta } : {}) });
const notFound = { error: { code: 'NOT_FOUND', message: 'Not found' } };

function route(url) {
  const { pathname: p } = url;
  const api = p.replace(/^\/api\/v1/, '');
  if (api === '/public-web/creatives') return [200, ok([creative])];
  if (api === '/public-web/pro') return [200, ok({ priceLabel: 'KES 1,200/month', priceMinor: 120000, currency: 'KES' })];
  if (api === '/public-web/opportunities') return [200, ok([opportunityCard], { page: 1, limit: 12, total: 1 })];
  if (api === `/public-web/opportunities/${opportunity.slug}`) return [200, ok(opportunity)];
  if (api === '/public-web/article-categories') return [200, ok([{ tag: 'business', count: 1 }, { tag: 'freelance', count: 1 }])];
  if (api === '/public-web/sitemap') {
    return [200, ok({
      creatives: [{ handle: creative.handle, updatedAt: NOW.toISOString() }],
      opportunities: [{ slug: opportunity.slug, updatedAt: NOW.toISOString() }],
      articles: [{ slug: article.slug, updatedAt: NOW.toISOString() }],
    })];
  }
  if (api === `/public-web/cv/nia_wairimu/${CV_TOKEN}`) return [200, ok(cv)];
  if (api.startsWith('/public-web/cv/')) return [404, notFound];
  if (api === '/articles') return [200, ok([article], { page: 1, limit: 9, total: 1 })];
  if (api === `/articles/${article.slug}`) return [200, ok(articleFull)];
  if (api === '/creatives/nia_wairimu') return [200, ok(profile)];
  if (api === '/creatives/nia_wairimu/projects') return [200, ok([projectCard])];
  if (api === `/creatives/nia_wairimu/projects/${PROJECT_ID}`) return [200, ok(project)];
  if (api.startsWith('/creatives/nia_wairimu/')) return [404, notFound];
  if (api === '/legal/TERMS' || api === '/legal/PRIVACY') return [200, ok(legal(api.slice(7)))];
  return [404, notFound];
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname === '/analytics.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript' });
    res.end('window.__analyticsLoaded = true;');
    return;
  }
  const [status, body] = route(url);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}).listen(PORT, '127.0.0.1', () => console.warn(`stub API on ${PORT}`));
