import { defineConfig, devices } from '@playwright/test';

const WEB_PORT = 3300;
const API_PORT = 3390;
// Site URLs are read at run time (lib/site.ts), so the test server and the tests agree on one value.
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL = 'https://atarah.app');

/**
 * End-to-end tests for the public web against a STUB of the public API (e2e/stub-api.mjs), so no database is
 * needed. The web is started from its production build:
 *   pnpm --filter @atarah/web build && pnpm --filter @atarah/web e2e
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: true,
  workers: 2, // a production server on a busy machine times out with more
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node e2e/stub-api.mjs',
      url: `http://127.0.0.1:${API_PORT}/api/v1/public-web/pro`,
      reuseExistingServer: !process.env.CI,
      env: { STUB_API_PORT: String(API_PORT) },
    },
    {
      command: `pnpm exec next start --port ${WEB_PORT}`,
      url: `http://localhost:${WEB_PORT}/robots.txt`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        ATARAH_API_BASE_URL: `http://127.0.0.1:${API_PORT}`,
        NEXT_PUBLIC_SITE_URL: SITE_URL,
        NEXT_PUBLIC_ANALYTICS_SRC: `http://127.0.0.1:${API_PORT}/analytics.js`,
        NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:55321',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'e2e-placeholder-key',
      },
    },
  ],
});
