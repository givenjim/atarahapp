// k6 load test for the Atarah API (P3-M7). Run through `node apps/backend/scripts/perf/run-k6.mjs`, which prepares the
// scratch database, starts the API and writes the fixtures file this script reads (K6_FIXTURES). LOCAL hardware only.
// Scenarios: sign-in (Supabase Auth password grant), home, search, opportunity list + detail, feed, lesson progress, booking
// (hold a slot, then initiate an M-Pesa payment against the in-process fake Daraja).
import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { Trend } from 'k6/metrics';

const fx = JSON.parse(open(__ENV.K6_FIXTURES));
const members = new SharedArray('members', () => fx.members);
const API = `${fx.api}/api/v1`;
const SCALE = Number(__ENV.LOAD_SCALE || 1);
const DUR = __ENV.LOAD_DURATION || '60s';

const t = {
  signin: new Trend('t_signin', true),
  home: new Trend('t_home', true),
  search_all: new Trend('t_search_all_kinds', true),
  search_opps: new Trend('t_search_opportunities', true),
  search_people: new Trend('t_search_people', true),
  opp_list: new Trend('t_opportunities_list', true),
  opp_detail: new Trend('t_opportunity_detail', true),
  feed: new Trend('t_feed', true),
  lesson: new Trend('t_lesson_progress', true),
  booking_hold: new Trend('t_booking_hold', true),
  booking_pay: new Trend('t_booking_payment', true),
};

const scenario = (exec, rate, vus) => ({
  executor: 'constant-arrival-rate',
  exec,
  rate: Math.max(1, Math.round(rate * SCALE)),
  timeUnit: '1s',
  duration: DUR,
  preAllocatedVUs: vus,
  maxVUs: vus * 4,
});

export const options = {
  scenarios: {
    signin: scenario('signin', 2, 5),
    home: scenario('home', 5, 10),
    search: scenario('search', 4, 10),
    opportunities: scenario('opportunities', 5, 10),
    feed: scenario('feed', 5, 10),
    lesson_progress: scenario('lessonProgress', 3, 5),
    booking: { ...scenario('booking', 1, 5), rate: 1, timeUnit: '2s' },
  },
  thresholds: {
    t_home: ['p(95)<300'],
    t_search_all_kinds: ['p(95)<300'],
    t_search_opportunities: ['p(95)<300'],
    t_search_people: ['p(95)<300'],
    t_opportunities_list: ['p(95)<300'],
    t_opportunity_detail: ['p(95)<300'],
    t_feed: ['p(95)<300'],
    t_lesson_progress: ['p(95)<600'],
    t_booking_hold: ['p(95)<600'],
    t_booking_payment: ['p(95)<600'],
    t_signin: ['p(95)<600'],
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

const pick = (a, i) => a[i % a.length];
const who = () => pick(members, __VU + __ITER);
const hdr = (m, extra = {}) => ({
  headers: { Authorization: `Bearer ${m.token}`, 'Content-Type': 'application/json', ...extra },
  responseCallback: http.expectedStatuses({ min: 200, max: 299 }),
});

function get(metric, m, path, name) {
  const r = http.get(`${API}${path}`, hdr(m));
  metric.add(r.timings.duration);
  check(r, { [`${name || path.split('?')[0]} 2xx`]: (x) => x.status >= 200 && x.status < 300 });
  return r;
}

export function signin() {
  const m = who();
  const r = http.post(
    `${fx.authUrl}/auth/v1/token?grant_type=password`,
    JSON.stringify({ email: m.email, password: fx.password }),
    { headers: { apikey: fx.publishableKey, 'Content-Type': 'application/json' } },
  );
  t.signin.add(r.timings.duration);
  check(r, { 'sign-in 200': (x) => x.status === 200 });
  // The fresh session is not mirrored into the scratch database's auth schema, so the API call with it is not made here.
}

export function home() {
  get(t.home, who(), '/home');
}

const WORDS = ['animation', 'music', 'film', 'grant', 'portfolio', 'design', 'photography'];
export function search() {
  const m = who();
  const i = __ITER;
  if (i % 3 === 0) get(t.search_all, m, `/search?q=${pick(WORDS, i)}`);
  else if (i % 3 === 1) get(t.search_opps, m, `/search?type=opportunities&q=${pick(WORDS, i)}`);
  else get(t.search_people, m, `/creatives?q=${pick(WORDS, i)}&limit=20`);
}

export function opportunities() {
  const m = who();
  get(t.opp_list, m, `/opportunities?limit=20&page=${1 + (__ITER % 20)}`);
  get(
    t.opp_detail,
    m,
    `/opportunities/${pick(fx.opportunityIds, __VU * 7 + __ITER)}`,
    '/opportunities/{id}',
  );
}

export function feed() {
  const m = who();
  const first = get(t.feed, m, '/community/feed?limit=20');
  const cursor =
    first.status === 200 ? first.json('data.nextCursor') || first.json('meta.nextCursor') : null;
  if (cursor) get(t.feed, m, `/community/feed?limit=20&cursor=${encodeURIComponent(cursor)}`);
}

export function lessonProgress() {
  const m = who();
  const lesson = pick(fx.lessonIds, __VU * 5 + __ITER);
  const r = http.put(
    `${API}/learning/lessons/${lesson}/progress`,
    JSON.stringify({ positionSeconds: 30 + (__ITER % 600) }),
    hdr(m),
  );
  t.lesson.add(r.timings.duration);
  check(r, { 'lesson progress 2xx': (x) => x.status >= 200 && x.status < 300 });
}

export function booking() {
  const m = pick(fx.bookers, __VU);
  const slot =
    fx.slots[(__VU * 997 + __ITER * 31 + Math.floor(Math.random() * 1000)) % fx.slots.length];
  const key = `k6-${__VU}-${__ITER}-${Date.now()}-padding`;
  const body = JSON.stringify({
    mentorId: fx.mentorId,
    sessionTypeId: fx.sessionTypeId,
    startsAt: slot,
    objective: 'Load test booking',
  });
  const r = http.post(`${API}/mentorship/bookings`, body, {
    ...hdr(m, { 'Idempotency-Key': key }),
    // A taken slot is a normal business answer under contention (409), not a failure.
    responseCallback: http.expectedStatuses({ min: 200, max: 299 }, 409),
  });
  t.booking_hold.add(r.timings.duration);
  check(r, { 'booking hold 201 or slot taken 409': (x) => x.status === 201 || x.status === 409 });
  if (r.status !== 201) return;
  const pay = http.post(
    `${API}/payments`,
    JSON.stringify({
      purpose: 'MENTORSHIP',
      referenceId: r.json('data.id'),
      method: 'MPESA',
      phone: '0712345678',
    }),
    hdr(m, { 'Idempotency-Key': `k6pay-${__VU}-${__ITER}-${Date.now()}-padding` }),
  );
  t.booking_pay.add(pay.timings.duration);
  check(pay, { 'payment initiated 201': (x) => x.status === 201 });
}
