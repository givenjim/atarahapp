// Starts the stub public API and the built web app together (used by Lighthouse CI: `lighthouserc.json`).
// Build first: `pnpm --filter @atarah/web build`.
import { spawn } from 'node:child_process';

process.env.STUB_API_PORT ??= '3390';
await import('./stub-api.mjs');

const web = spawn('pnpm', ['exec', 'next', 'start', '--port', '3300'], {
  stdio: 'inherit',
  shell: true,
  env: {
    ...process.env,
    ATARAH_API_BASE_URL: `http://127.0.0.1:${process.env.STUB_API_PORT}`,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://atarah.app',
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:55321',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'lhci-placeholder-key',
  },
});
const stop = () => web.kill();
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
web.on('exit', (code) => process.exit(code ?? 0));
