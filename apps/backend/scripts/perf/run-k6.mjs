// Load test with k6 (P3-M7). LOCAL ONLY, against the scratch database `atarah_perf` (setup-perf-db.mjs and
// load-volume.mjs first). It creates throw-away members in the LOCAL Supabase Auth, mirrors them into the scratch database,
// makes one approved mentor (weekly availability, one session type) and enables the M-Pesa flag there, starts the API with
// the fake Daraja preloaded (no Safaricom credentials exist) on port 3058 with throttling off, probes every scenario once,
// runs `grafana/k6` in Docker, writes the k6 summary JSON to --out and removes everything it created.
//
//   node apps/backend/scripts/perf/run-k6.mjs [--scale=1] [--duration=60s] [--out=<dir>]
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const backend = join(here, '..', '..');
const root = join(backend, '..', '..');
const require = createRequire(join(backend, 'package.json'));
const pg = require('pg');
const { createClient } = require('@supabase/supabase-js');
const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d;
const SCALE = arg('scale', '1');
const DURATION = arg('duration', '60s');
const OUT = arg('out', join(tmpdir(), 'atarah-k6'));
mkdirSync(OUT, { recursive: true });
const PORT = 3058;
const API_LOCAL = `http://127.0.0.1:${PORT}`;
const PASSWORD = 'K6-load-pass-1';
const DOMAIN = 'k6-run.atarah.test';

const env = Object.fromEntries(
  readFileSync(join(backend, '.env'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [
      l.slice(0, l.indexOf('=')),
      l
        .slice(l.indexOf('=') + 1)
        .trim()
        .replace(/^"|"$/g, ''),
    ]),
);
const status = JSON.parse(
  (() => {
    const out = execFileSync('npx', ['supabase', 'status', '-o', 'json'], {
      cwd: root,
      encoding: 'utf8',
      shell: true,
    });
    return out.slice(out.indexOf('{'));
  })(),
);
const perfUrl = 'postgresql://supabase_admin:postgres@127.0.0.1:55322/atarah_perf';
const backendUrl = `postgresql://atarah_backend:${encodeURIComponent(env.ATARAH_BACKEND_DB_PASSWORD)}@127.0.0.1:55322/atarah_perf`;
const db = new pg.Client({ connectionString: perfUrl });
await db.connect();
const q = (s, p) => db.query(s, p);

async function cleanup() {
  // Scratch database only: bookings and payments made by the run are removed with foreign keys relaxed.
  const ids = `SELECT id FROM users WHERE email LIKE '%@${DOMAIN}'`;
  await q('SET session_replication_role = replica');
  await q(`DELETE FROM payments WHERE "payerId" IN (${ids})`);
  await q(
    `DELETE FROM mentorship_bookings WHERE "menteeId" IN (${ids}) OR "mentorUserId" IN (${ids})`,
  );
  await q('SET session_replication_role = DEFAULT');
  await q(
    `DELETE FROM mentor_profiles WHERE "userId" IN (SELECT id FROM users WHERE email LIKE '%@${DOMAIN}')`,
  );
  await q(`DELETE FROM creative_profiles WHERE handle LIKE 'k6_run_%'`);
  await q(`DELETE FROM users WHERE email LIKE '%@${DOMAIN}'`);
  await q(`DELETE FROM auth.users WHERE email LIKE '%@${DOMAIN}'`);
}
const admin = createClient(status.API_URL, status.SECRET_KEY ?? status.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
// The members live in the real local Auth (the `postgres` database); remove leftovers of an interrupted run through its API.
async function removeAuthUsers() {
  for (let page = 1; page < 20; page += 1) {
    const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    const hit = (data?.users ?? []).filter((u) => (u.email ?? '').endsWith(`@${DOMAIN}`));
    for (const u of hit) await admin.auth.admin.deleteUser(u.id);
    if (!data?.users?.length || data.users.length < 200) break;
  }
}
await cleanup();
await removeAuthUsers();
const publishable = status.PUBLISHABLE_KEY ?? status.ANON_KEY;

const [disc] = (await q('SELECT id FROM disciplines ORDER BY "sortOrder" LIMIT 1')).rows;
const [cty] = (await q('SELECT id, "countryId" FROM counties ORDER BY "sortOrder" LIMIT 1')).rows;
const [pro] = (await q(`SELECT id FROM membership_plans WHERE key = 'PRO'`)).rows;
const lessons = (
  await q(
    `SELECT l.id, l."courseId" FROM lessons l JOIN learning_contents lc ON lc.id = l."courseId" WHERE lc.slug LIKE 'perf-learn-%' AND lc.access = 'FREE' AND l.sequence = 1 ORDER BY lc.slug LIMIT 30`,
  )
).rows;
const oppIds = (
  await q(
    `SELECT id FROM opportunities WHERE slug LIKE 'perf-opp-%' AND status = 'PUBLISHED' ORDER BY slug LIMIT 400`,
  )
).rows.map((r) => r.id);
if (oppIds.length === 0 || lessons.length === 0)
  throw new Error('The volume seed is missing: run setup-perf-db.mjs and load-volume.mjs first.');

async function member(label, { proUntil = false } = {}) {
  const email = `${label}@${DOMAIN}`;
  const c = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: `K6 ${label}` },
  });
  if (c.error) throw c.error;
  const id = c.data.user.id;
  await q('SET session_replication_role = replica');
  await q(
    `INSERT INTO users (id, email, "emailVerifiedAt", "fullName", status, "isDemo", "createdAt", "updatedAt") VALUES ($1,$2,now(),$3,'ACTIVE',true,now(),now()) ON CONFLICT DO NOTHING`,
    [id, email, `K6 ${label}`],
  );
  const prof = (
    await q(
      `INSERT INTO creative_profiles (id, "userId", handle, "displayName", headline, bio, "primaryDisciplineId", "countryId", "countyId", "onboardingStep", "onboardingCompletedAt", "completionPercent", "createdAt", "updatedAt")
       VALUES (gen_random_uuid(), $1, $2, $3, 'K6 headline', 'K6 bio', $4, $5, $6, 'DONE', now(), 70, now(), now()) RETURNING id`,
      [id, `k6_run_${label.replace(/\W/g, '_')}`, `K6 ${label}`, disc.id, cty.countryId, cty.id],
    )
  ).rows[0].id;
  await q(
    'INSERT INTO creative_disciplines ("profileId","disciplineId","isPrimary") VALUES ($1,$2,true)',
    [prof, disc.id],
  );
  await q(
    `INSERT INTO creative_skills ("profileId","skillId",level,source) SELECT $1, id, 'INTERMEDIATE', 'SELF_DECLARED' FROM skills ORDER BY "sortOrder" LIMIT 4 ON CONFLICT DO NOTHING`,
    [prof],
  );
  await q(
    `INSERT INTO connections (id, "requesterId", "addresseeId", status, "createdAt", "updatedAt")
     SELECT gen_random_uuid(), $1, u.id, 'ACCEPTED', now(), now() FROM users u WHERE u.email LIKE 'perf.%@perf.atarah.test' ORDER BY u.email LIMIT 15`,
    [id],
  );
  await q(
    `INSERT INTO group_memberships (id, "groupId", "userId", role, "createdAt", "updatedAt") SELECT gen_random_uuid(), g.id, $1, 'MEMBER', now(), now() FROM groups g WHERE g.slug LIKE 'perf-group-%' ORDER BY g.slug LIMIT 4 ON CONFLICT DO NOTHING`,
    [id],
  );
  await q(
    `INSERT INTO notifications (id, "userId", category, title, body, "deepLink", "readAt", "createdAt", "updatedAt")
     SELECT gen_random_uuid(), $1, 'COMMUNITY', 'K6 notification ' || k, 'Body', '/home', CASE WHEN k % 4 = 0 THEN NULL ELSE now() END, now() - k * interval '5 minute', now() FROM generate_series(1, 100) k`,
    [id],
  );
  for (const l of lessons)
    await q(
      `INSERT INTO enrolments (id, "userId", "courseId", "enrolledAt") VALUES (gen_random_uuid(), $1, $2, now()) ON CONFLICT DO NOTHING`,
      [id, l.courseId],
    );
  if (proUntil)
    await q(
      `INSERT INTO memberships (id, "userId", "planId", source, status, "startsAt", "currentPeriodEnd", "createdAt", "updatedAt") VALUES (gen_random_uuid(), $1, $2, 'ADMIN_GRANT', 'ACTIVE', now(), now() + interval '30 days', now(), now())`,
      [id, pro.id],
    );
  await q('SET session_replication_role = DEFAULT');
  const anon = createClient(status.API_URL, publishable, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const s = await anon.auth.signInWithPassword({ email, password: PASSWORD });
  if (s.error) throw s.error;
  const claims = JSON.parse(
    Buffer.from(s.data.session.access_token.split('.')[1], 'base64url').toString(),
  );
  await q('SET session_replication_role = replica');
  await q(
    `INSERT INTO auth.users (id, aud, role, email, email_confirmed_at, created_at, updated_at) VALUES ($1,'authenticated','authenticated',$2,now(),now(),now()) ON CONFLICT DO NOTHING`,
    [id, email],
  );
  await q(
    `INSERT INTO auth.sessions (id, user_id, created_at, updated_at) VALUES ($1,$2,now(),now()) ON CONFLICT DO NOTHING`,
    [claims.session_id, id],
  );
  await q('SET session_replication_role = DEFAULT');
  return { id, email, token: s.data.session.access_token };
}

let api = null;
try {
  console.log('Creating members (local Supabase Auth, mirrored into atarah_perf)');
  const members = [];
  for (let i = 0; i < 20; i += 1) members.push(await member(`u${i}`));
  const bookers = [];
  for (let i = 0; i < 6; i += 1) bookers.push(await member(`booker${i}`, { proUntil: true }));
  const mentorUser = await member('mentor');
  const m = (
    await q(
      `INSERT INTO mentor_profiles (id, "userId", headline, "yearsExperience", bio, "expertiseTags", "disciplineIds", credentials, "timeZone", "videoCallLink", status, "approvedAt", "createdAt", "updatedAt")
       VALUES (gen_random_uuid(), $1, 'K6 mentor', 8, 'K6 mentor bio', ARRAY['Editing'], ARRAY[]::uuid[], '[]', 'Africa/Nairobi', 'https://meet.example.com/k6', 'APPROVED', now(), now(), now()) RETURNING id`,
      [mentorUser.id],
    )
  ).rows[0].id;
  const st = (
    await q(
      `INSERT INTO mentor_session_types (id, "mentorId", name, "durationMinutes", "priceMinor", currency, format, "sessionCount", active, "createdAt", "updatedAt")
       VALUES (gen_random_uuid(), $1, 'K6 session', 45, 150000, 'KES', 'VIDEO_CALL', 1, true, now(), now()) RETURNING id`,
      [m],
    )
  ).rows[0].id;
  for (let d = 1; d <= 7; d += 1)
    await q(
      `INSERT INTO mentor_availability (id, "mentorId", weekday, "startMinute", "endMinute", "timeZone", "createdAt", "updatedAt") VALUES (gen_random_uuid(), $1, $2, 480, 1080, 'Africa/Nairobi', now(), now())`,
      [m, d],
    );

  console.log('Starting the API with the fake Daraja preloaded');
  const apiEnv = {
    ...process.env,
    ...env,
    ATARAH_ENV: 'test',
    ATARAH_PORT: String(PORT),
    ATARAH_PUBLIC_URL: API_LOCAL,
    ATARAH_DATABASE_URL: backendUrl,
    ATARAH_DIRECT_URL: perfUrl,
    ATARAH_REDIS_URL: 'redis://localhost:56379/13',
    ATARAH_SUPABASE_URL: status.API_URL,
    ATARAH_SUPABASE_SECRET_KEY: status.SECRET_KEY ?? status.SERVICE_ROLE_KEY,
    ATARAH_MPESA_ENV: 'sandbox',
    ATARAH_MPESA_CONSUMER_KEY: 'load-key',
    ATARAH_MPESA_CONSUMER_SECRET: 'load-secret',
    ATARAH_MPESA_SHORTCODE: '174379',
    ATARAH_MPESA_PASSKEY: 'load-passkey',
    ATARAH_MPESA_CALLBACK_TOKEN: 'k6-load-callback-token-0000000000000000',
    NODE_OPTIONS:
      `${process.env.NODE_OPTIONS ?? ''} --require ${join(here, 'fake-daraja.cjs').replace(/\\/g, '/')}`.trim(),
  };
  api = spawn('node', ['node_modules/ts-node/dist/bin.js', '--transpile-only', 'src/main.ts'], {
    cwd: backend,
    env: apiEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  api.stdout.on('data', (d) => (log += d));
  api.stderr.on('data', (d) => (log += d));
  for (let i = 0; ; i += 1) {
    await new Promise((r) => setTimeout(r, 1500));
    try {
      if ((await fetch(`${API_LOCAL}/health/ready`)).ok) break;
    } catch {
      /* not yet */
    }
    if (api.exitCode !== null || i > 120)
      throw new Error(`API did not start:\n${log.slice(0, 1200)}`);
  }
  await q(`UPDATE feature_flags SET enabled = true WHERE key = 'payments-mpesa'`);
  await new Promise((r) => setTimeout(r, 6000)); // flag cache

  const call = async (token, method, path, body, key) => {
    const res = await fetch(`${API_LOCAL}/api/v1${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(key ? { 'Idempotency-Key': key } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const t = await res.text();
    return { status: res.status, json: t ? JSON.parse(t) : null };
  };
  const from = new Date(Date.now() + 60 * 3_600_000);
  const to = new Date(from.getTime() + 10 * 86_400_000);
  const slotsRes = await call(
    bookers[0].token,
    'GET',
    `/mentors/${m}/slots?sessionTypeId=${st}&from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`,
  );
  const slots = (slotsRes.json?.data?.slots ?? []).map((s) => s.startsAt);
  console.log(`  slots: ${slots.length} (HTTP ${slotsRes.status})`);

  console.log('Probing each scenario once');
  const probes = {
    home: await call(members[0].token, 'GET', '/home'),
    search: await call(members[0].token, 'GET', '/search?q=perf'),
    feed: await call(members[0].token, 'GET', '/community/feed?limit=20'),
    opps: await call(members[0].token, 'GET', `/opportunities/${oppIds[0]}`),
    lesson: await call(members[0].token, 'PUT', `/learning/lessons/${lessons[0].id}/progress`, {
      positionSeconds: 10,
    }),
    book: await call(
      bookers[0].token,
      'POST',
      '/mentorship/bookings',
      { mentorId: m, sessionTypeId: st, startsAt: slots[0], objective: 'probe' },
      `probe-${Date.now()}-padding`,
    ),
  };
  for (const [k, v] of Object.entries(probes))
    console.log(
      `  ${k.padEnd(8)} HTTP ${v.status}${v.status >= 300 ? ' ' + JSON.stringify(v.json)?.slice(0, 200) : ''}`,
    );
  if (probes.book.status === 201) {
    const p = await call(
      bookers[0].token,
      'POST',
      '/payments',
      {
        purpose: 'MENTORSHIP',
        referenceId: probes.book.json.data.id,
        method: 'MPESA',
        phone: '0712345678',
      },
      `probepay-${Date.now()}-padding`,
    );
    console.log(
      `  payment  HTTP ${p.status}${p.status >= 300 ? ' ' + JSON.stringify(p.json)?.slice(0, 200) : ''}`,
    );
  }

  const dockerHost = 'host.docker.internal';
  const fixtures = {
    api: `http://${dockerHost}:${PORT}`,
    authUrl: status.API_URL.replace('127.0.0.1', dockerHost).replace('localhost', dockerHost),
    publishableKey: publishable,
    password: PASSWORD,
    members: members.map(({ email, token }) => ({ email, token })),
    bookers: bookers.map(({ email, token }) => ({ email, token })),
    opportunityIds: oppIds,
    lessonIds: lessons.map((l) => l.id),
    mentorId: m,
    sessionTypeId: st,
    slots,
  };
  writeFileSync(join(OUT, 'fixtures.json'), JSON.stringify(fixtures));
  copyFileSync(join(here, 'k6-load.js'), join(OUT, 'k6-load.js'));
  console.log(`Running k6 (scale ${SCALE}, ${DURATION}, all scenarios together)`);
  const r = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '-v',
      `${OUT}:/work`,
      '-e',
      'K6_FIXTURES=/work/fixtures.json',
      '-e',
      `LOAD_SCALE=${SCALE}`,
      '-e',
      `LOAD_DURATION=${DURATION}`,
      'grafana/k6',
      'run',
      '--summary-export',
      '/work/summary.json',
      '/work/k6-load.js',
    ],
    { stdio: 'inherit' },
  );
  console.log(
    `k6 exit code ${r.status} (non-zero means a threshold was missed or a check failed). Summary: ${join(OUT, 'summary.json')}`,
  );
} finally {
  api?.kill();
  await cleanup().catch((e) => console.log('cleanup failed:', e.message));
  await removeAuthUsers().catch((e) => console.log('auth cleanup failed:', e.message));
  await q(`UPDATE feature_flags SET enabled = false WHERE key = 'payments-mpesa'`).catch(() => {});
  await db.end();
}
