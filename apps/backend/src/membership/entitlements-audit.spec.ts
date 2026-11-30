import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import 'reflect-metadata';
import { ENTITLEMENT } from '../access/decorators';

/**
 * P2-M2 audit of premium endpoints (unit level). Every route that carries `@RequiresEntitlement` must be on the list
 * below, and every route on the list must carry it, so a new premium route cannot ship unlisted and a listed one cannot
 * lose its check. Premium behaviour that is decided inside a service (learning content, verification re-checks) is
 * listed with the file that must keep calling the check. The HTTP behaviour (Free refused with PREMIUM_REQUIRED, Pro
 * allowed, lapsed refused) is exercised in `test/membership.int-spec.ts` against this same list.
 */
export const PREMIUM_ROUTES: ReadonlyArray<{
  method: string;
  path: string;
  entitlement: string;
}> = [
  { method: 'GET', path: 'mentors/:id/slots', entitlement: 'MENTORSHIP_BOOKING' },
  { method: 'POST', path: 'mentorship/bookings', entitlement: 'MENTORSHIP_BOOKING' },
  { method: 'POST', path: 'verification/creative/start', entitlement: 'CREATIVE_VERIFICATION' },
  { method: 'POST', path: 'verification/skills/:skillId/start', entitlement: 'SKILL_VERIFICATION' },
];

/** Service-level gates: the file must call the entitlement check (`needle`) the stated number of times or more. */
export const SERVICE_GATES: ReadonlyArray<{
  file: string;
  needle: string;
  atLeast: number;
  what: string;
}> = [
  {
    file: 'learning/learning.service.ts',
    needle: 'assertAccess(userId, row.access)',
    atLeast: 3,
    what: 'premium course enrol, item start and progress',
  },
  {
    file: 'learning/lesson.service.ts',
    needle: 'assertAccess(userId',
    atLeast: 1,
    what: 'premium lessons and video address',
  },
  {
    file: 'verification/verification.service.ts',
    needle: 'hasEntitlement(userId, key)',
    atLeast: 1,
    what: 'verification changes re-check Pro, so a lapsed member cannot keep editing',
  },
  {
    file: 'verification/verification.service.ts',
    needle: 'this.requireEntitlement(userId, ',
    atLeast: 3,
    what: 'P2-M6: starting, editing and submitting a verification case each re-check the entitlement',
  },
  {
    file: 'mentorship/mentorship.service.ts',
    needle: "hasEntitlement(userId, 'MENTORSHIP_BOOKING')",
    atLeast: 2,
    what: 'P2-M4/M5: the hub and directory report canBook from the entitlement; slots and bookings are route-gated',
  },
  {
    file: 'membership/membership.service.ts',
    needle: 'async quote(',
    atLeast: 1,
    what: 'P2-M2: the MEMBERSHIP payment purpose is priced only by the server',
  },
];
// P2-M8 note: the marketplace (P2-M3) and Creative CV / EPK (P2-M7) have no premium routes by design (listing, enquiring,
// building and sharing a CV are free); the Pro-only actions of Phase 2 are exactly the routes and gates listed here.

const SRC = join(__dirname, '..');

function controllerFiles(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) controllerFiles(p, out);
    else if (f.endsWith('.controller.ts')) out.push(p);
  }
  return out;
}

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** Every route in the application that carries an entitlement requirement, read from the decorator metadata. */
function gatedRoutes(): Array<{ method: string; path: string; entitlement: string; file: string }> {
  const found: Array<{ method: string; path: string; entitlement: string; file: string }> = [];
  for (const file of controllerFiles(SRC)) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require(file) as Record<string, unknown>;
    for (const cls of Object.values(mod)) {
      if (typeof cls !== 'function') continue;
      const base = Reflect.getMetadata('path', cls) as string | undefined;
      if (base === undefined) continue;
      const classKey = Reflect.getMetadata(ENTITLEMENT, cls) as string | undefined;
      for (const name of Object.getOwnPropertyNames(cls.prototype)) {
        const handler = (cls.prototype as Record<string, unknown>)[name];
        if (typeof handler !== 'function') continue;
        const route = Reflect.getMetadata('path', handler) as string | undefined;
        const method = Reflect.getMetadata('method', handler) as number | undefined;
        if (route === undefined || method === undefined) continue;
        const key = (Reflect.getMetadata(ENTITLEMENT, handler) as string | undefined) ?? classKey;
        if (!key) continue;
        found.push({
          method: METHODS[method] ?? String(method),
          path: [base, route].filter((s) => s && s !== '/').join('/'),
          entitlement: key,
          file: file.replace(SRC, 'src'),
        });
      }
    }
  }
  return found;
}

describe('premium endpoint audit', () => {
  const found = gatedRoutes();
  const key = (r: { method: string; path: string; entitlement: string }) =>
    `${r.method} /${r.path} -> ${r.entitlement}`;

  it('lists every route that carries @RequiresEntitlement, and only those', () => {
    expect(found.map(key).sort()).toEqual(PREMIUM_ROUTES.map(key).sort());
  });

  it('uses only entitlement keys that exist', () => {
    const known = [
      'MENTORSHIP_BOOKING',
      'CREATIVE_VERIFICATION',
      'SKILL_VERIFICATION',
      'REDUCED_MARKETPLACE_FEES',
      'PREMIUM_CONTENT',
    ];
    for (const r of PREMIUM_ROUTES) expect(known).toContain(r.entitlement);
  });

  it.each(SERVICE_GATES)('keeps the service-level check: $what', (gate) => {
    const text = readFileSync(join(SRC, gate.file), 'utf8');
    const count = text.split(gate.needle).length - 1;
    expect(count).toBeGreaterThanOrEqual(gate.atLeast);
  });

  it('keeps Pro out of free-tier routes: reading the membership and paying are not gated', () => {
    const paths = found.map((r) => r.path);
    expect(paths.some((p) => p.startsWith('me/membership') || p.startsWith('payments'))).toBe(
      false,
    );
  });
});
