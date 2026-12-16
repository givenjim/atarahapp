/**
 * `atarah.app/{handle}` shares the root of the site with fixed routes. Static segments always win in the Next
 * router, and this list makes the dynamic `[handle]` route refuse the same words explicitly (a 404, never a
 * profile). The backend refuses them at sign-up too (`RESERVED_HANDLES` in apps/backend/src/creative/handle.ts);
 * a test keeps the two lists in step. Handles are `[a-z0-9_]{3,30}`, so file-like routes (`rss.xml`,
 * `sitemap.xml`, `.well-known`) and hyphenated ones (`sign-in`) can never collide.
 */
export const HANDLE_PATTERN = /^[a-z0-9_]{3,30}$/;

/** Top-level fixed routes of the web app that are plain words (and so could be someone's handle). */
export const FIXED_ROUTES = [
  'account',
  'articles',
  'join',
  'legal',
  'opportunities',
  'api',
  'admin',
  'cookies',
  'download',
  'pro',
  'help',
  'about',
  'contact',
  'pricing',
] as const;

/** Words the backend reserves (kept in step by the test in reserved.test.ts). */
export const RESERVED_HANDLES: ReadonlySet<string> = new Set([
  ...FIXED_ROUTES,
  'administrator',
  'app',
  'atarah',
  'support',
  'security',
  'staff',
  'team',
  'moderator',
  'mod',
  'root',
  'system',
  'official',
  'luxaion',
  'terms',
  'privacy',
  'login',
  'signin',
  'signup',
  'register',
  'settings',
  'profile',
  'passport',
  'explore',
  'community',
  'learn',
  'mentors',
  'marketplace',
  'home',
  'me',
  'null',
  'undefined',
  'blog',
  'news',
  'sitemap',
  'robots',
  'rss',
  'feed',
  'projects',
  'creatives',
  'events',
  'courses',
  'static',
  'public',
  'assets',
  'www',
]);

/** Whether `segment` may be shown as a profile page. */
export const isProfileHandle = (segment: string): boolean =>
  HANDLE_PATTERN.test(segment) && !RESERVED_HANDLES.has(segment);
