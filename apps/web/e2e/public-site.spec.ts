import { expect, test } from '@playwright/test';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://atarah.app').replace(/\/$/, '');
const CV_TOKEN = 'valid_token_valid_token_valid_token_0123456789a';

test.describe('landing -> profile -> join', () => {
  test('a visitor discovers a creative on the landing page, opens the profile and reaches sign-up', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('One creative identity');
    // Featured creative, opportunity and article come from the API.
    await page.getByRole('link', { name: 'Nia Wairimu' }).click();
    await expect(page).toHaveURL(/\/nia_wairimu$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Nia Wairimu' })).toBeVisible();
    await expect(page.getByText('I photograph people and places across Nairobi.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Market Light' })).toBeVisible();

    // The call to join leads to a working sign-up form.
    await page.getByRole('link', { name: /join atarah/i }).first().click();
    await expect(page).toHaveURL(/\/join$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Join Atarah' })).toBeVisible();
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible();
  });

  test('only PUBLIC sections render: no location, contact or locked sections', async ({ page }) => {
    await page.goto('/nia_wairimu');
    const body = await page.locator('main').innerText();
    expect(body).not.toMatch(/@.*\.(com|org)/); // no email shown
    await expect(page.getByRole('heading', { name: 'Contact' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Experience' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Services' })).toHaveCount(0);
  });

  test('public project page', async ({ page }) => {
    await page.goto('/nia_wairimu');
    await page.getByRole('link', { name: 'Market Light' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Market Light' })).toBeVisible();
    await expect(page.getByText('A series on Nairobi markets at first light.')).toBeVisible();
  });
});

test.describe('route collisions between /{handle} and fixed routes', () => {
  test('fixed routes win; reserved and unknown words are 404, never a profile', async ({ page }) => {
    expect((await page.goto('/articles'))?.status()).toBe(200);
    expect((await page.goto('/opportunities'))?.status()).toBe(200);
    for (const path of ['/admin', '/help', '/pro', '/nobody_here', '/ab']) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(404);
    }
  });
});

test.describe('shared CV', () => {
  test('renders with a valid token, noindex, and refuses a bad one', async ({ page, request }) => {
    const res = await page.goto(`/nia_wairimu/cv/${CV_TOKEN}`);
    expect(res?.status()).toBe(200);
    expect(res?.headers()['x-robots-tag']).toContain('noindex');
    expect(res?.headers()['referrer-policy']).toBe('no-referrer');
    await expect(page.getByRole('heading', { level: 1, name: 'Nia Wairimu' })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    const bad = await request.get('/nia_wairimu/cv/not_a_real_token');
    expect(bad.status()).toBe(404);
  });
});

test.describe('opportunities', () => {
  test('list, detail with Save in the app prompt and external apply notice', async ({ page }) => {
    await page.goto('/opportunities');
    await page.getByRole('link', { name: 'Film Fund 2027' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Film Fund 2027' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Save it in the app' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open in the app' })).toHaveAttribute(
      'href',
      /^atarah:\/\/app\/opportunities\//,
    );
    await expect(page.getByText('You leave Atarah to apply')).toBeVisible();
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(JSON.parse(ld!)['@type']).toBe('WebPage');
  });
});

test.describe('articles', () => {
  test('detail has Article structured data, categories filter and an RSS feed', async ({ page, request }) => {
    await page.goto('/articles');
    await expect(page.getByRole('link', { name: /Business \(1\)/ })).toBeVisible();
    await page.getByRole('link', { name: 'Pricing your creative work' }).click();
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(ld['@type']).toBe('Article');
    expect(ld.headline).toBe('Pricing your creative work');
    expect(ld.datePublished).toBe('2026-11-20T08:00:00Z');
    await expect(page.getByRole('heading', { level: 2, name: 'Start with your costs' })).toBeVisible();

    const rss = await request.get('/rss.xml');
    expect(rss.headers()['content-type']).toContain('application/rss+xml');
    const xml = await rss.text();
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain(`${SITE}/articles/pricing-your-work`);
  });
});

test.describe('legal and cookie consent', () => {
  test('legal pages show the DRAFT marker', async ({ page }) => {
    for (const path of ['/legal/terms', '/legal/privacy', '/legal/cookies']) {
      await page.goto(path);
      await expect(page.getByText(/DRAFT — pending legal review/).first()).toBeVisible();
    }
  });

  test('analytics load only after the visitor accepts', async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'Cookie notice' })).toBeVisible();
    await expect(page.locator('script[data-atarah-analytics]')).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __analyticsLoaded?: boolean }).__analyticsLoaded)).toBeUndefined();

    await page.getByRole('button', { name: 'Accept analytics' }).click();
    await expect(page.locator('script[data-atarah-analytics]')).toHaveCount(1);
    await expect(page.getByRole('region', { name: 'Cookie notice' })).toHaveCount(0);
    await page.reload();
    await expect(page.locator('script[data-atarah-analytics]')).toHaveCount(1);
  });

  test('"Essential only" never loads analytics', async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/');
    await page.getByRole('button', { name: 'Essential only' }).click();
    await page.reload();
    await expect(page.locator('script[data-atarah-analytics]')).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Cookie notice' })).toHaveCount(0);
  });
});

test.describe('SEO', () => {
  test('metadata, canonical, Open Graph and the per-profile OG image', async ({ page, request }) => {
    await page.goto('/nia_wairimu');
    await expect(page).toHaveTitle(/Nia Wairimu \(@nia_wairimu\)/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/nia_wairimu`);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Nia Wairimu/);
    const og = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(og).toContain('/nia_wairimu/opengraph-image');
    const img = await request.get(new URL(og!).pathname);
    expect(img.status()).toBe(200);
    expect(img.headers()['content-type']).toBe('image/png');
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(ld['@type']).toBe('ProfilePage');
    expect(ld.mainEntity.name).toBe('Nia Wairimu');
  });

  test('sitemap lists static and dynamic pages; robots points at it and blocks member pages', async ({ request }) => {
    const sm = await (await request.get('/sitemap.xml')).text();
    for (const u of [
      `${SITE}/`,
      `${SITE}/opportunities`,
      `${SITE}/nia_wairimu`,
      `${SITE}/opportunities/film-fund-2027`,
      `${SITE}/articles/pricing-your-work`,
    ]) {
      expect(sm).toContain(`<loc>${u}</loc>`);
    }
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
    expect(robots).toContain('Disallow: /account');
  });

  test('every public page has one h1, a lang attribute, a skip link and a main landmark', async ({ page }) => {
    for (const path of ['/', '/opportunities', '/articles', '/join', '/legal/terms', '/nia_wairimu']) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveCount(1);
    }
  });
});

test.describe('deep links', () => {
  test('assetlinks.json and apple-app-site-association are valid JSON for the app ids', async ({ request }) => {
    const al = await request.get('/.well-known/assetlinks.json');
    expect(al.headers()['content-type']).toContain('application/json');
    const alJson = await al.json();
    expect(alJson[0].relation).toContain('delegate_permission/common.handle_all_urls');
    expect(alJson[0].target.package_name).toBe('app.atarah.mobile');
    // No fingerprint is configured in this run, so the response says it is a placeholder.
    expect(al.headers()['x-atarah-status']).toBe('placeholder-no-fingerprint');

    const aasa = await request.get('/.well-known/apple-app-site-association');
    expect(aasa.headers()['content-type']).toContain('application/json');
    const j = await aasa.json();
    expect(j.applinks.details[0].appIDs[0]).toMatch(/\.app\.atarah\.mobile$/);
    expect(aasa.headers()['x-atarah-status']).toBe('placeholder-no-team-id');
  });
});

test.describe('member web', () => {
  test('signed-out visitors to /account are sent to sign in, and the form works as a form', async ({ page }) => {
    await page.goto('/account');
    await expect(page).toHaveURL(/\/sign-in\?next=\/account/);
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.locator('p.error')).toContainText('Enter your email address and password');
  });
});
