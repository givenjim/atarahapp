import { type Visibility } from '@prisma/client';
import { CAPABILITIES, CAPABILITY_IDS } from '../capabilities';
import { hasContactDetails } from '../moderation';
import {
  ALLOWLIST,
  applyContextPolicy,
  contextText,
  type RawFields,
  type SectionVisibilities,
} from './context-policy';

const VISIBILITIES: Visibility[] = ['PUBLIC', 'MEMBERS', 'PRIVATE'];

/** Small seeded PRNG (mulberry32) so property runs are reproducible. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORDS = ['design', 'film', 'Nairobi', 'music', 'brand', 'story', 'colour', 'sound', 'craft'];
const NOISE = [
  'reach me on +254 712 345 678',
  'mail jane.doe@example.com',
  'call 0712345678 now',
  'see https://example.com/me?token=abc123',
  'ID 12345678',
  'card 4111 1111 1111 1111',
];

function text(rand: () => number): string {
  const n = 1 + Math.floor(rand() * 8);
  const parts: string[] = [];
  for (let i = 0; i < n; i++) parts.push(WORDS[Math.floor(rand() * WORDS.length)]!);
  if (rand() < 0.5) parts.push(NOISE[Math.floor(rand() * NOISE.length)]!);
  return parts.join(' ');
}

/** Raw data for every allowlisted field of a capability, plus fields no capability may ever read. */
function rawFor(capability: (typeof CAPABILITY_IDS)[number], rand: () => number) {
  const raw: Record<string, string | string[]> = {};
  for (const f of ALLOWLIST[capability]) {
    raw[f.id] =
      f.kind === 'text'
        ? text(rand)
        : Array.from({ length: 1 + Math.floor(rand() * 4) }, () => text(rand));
  }
  const forbidden: Record<string, string> = {
    'user.email': 'SECRET-EMAIL-91 secret.person@example.com',
    'user.phone': 'SECRET-PHONE-92 +254700000092',
    'contact.email': 'SECRET-CONTACT-93',
    'identity.nationalId': 'SECRET-ID-94 29384756',
    'verification.evidence': 'SECRET-EVIDENCE-95 passport.pdf',
    'payment.mpesaReceipt': 'SECRET-PAYMENT-96 QHX12345AB',
    'other.privateNote': 'SECRET-OTHER-MEMBER-97',
    'profile.privateNotes': 'SECRET-NOTES-98',
  };
  Object.assign(raw, forbidden);
  return { raw, forbiddenSentinels: Object.values(forbidden).map((v) => v.split(' ')[0]) };
}

describe('context policy: leak tests', () => {
  it('never lets a field outside the capability allowlist through (random data, every capability)', () => {
    const rand = rng(20261203);
    for (let i = 0; i < 300; i++) {
      for (const cap of CAPABILITY_IDS) {
        const { raw, forbiddenSentinels } = rawFor(cap, rand);
        const ctx = applyContextPolicy(cap, raw as RawFields, {});
        const allowed = new Set(ALLOWLIST[cap].map((f) => f.id));
        for (const key of Object.keys(ctx.fields)) expect(allowed.has(key)).toBe(true);
        const dump = JSON.stringify(ctx);
        for (const s of forbiddenSentinels) expect(dump).not.toContain(s);
      }
    }
  });

  it('strips contact details and ids out of allowed free text', () => {
    const rand = rng(7);
    for (let i = 0; i < 300; i++) {
      for (const cap of CAPABILITY_IDS) {
        const { raw } = rawFor(cap, rand);
        const ctx = applyContextPolicy(cap, raw as RawFields, {});
        expect(hasContactDetails(contextText(ctx))).toBe(false);
        expect(contextText(ctx)).not.toMatch(/@|https?:\/\//);
      }
    }
  });

  it('withholds PRIVATE-section fields from publishable capabilities, for every visibility combination', () => {
    // Exhaustive over the sections that gate any field: 3 x 3 = 9 combinations (others are irrelevant but randomised).
    const rand = rng(99);
    for (const cap of CAPABILITY_IDS) {
      const gated = ALLOWLIST[cap].filter((f) => f.section);
      for (const loc of VISIBILITIES) {
        for (const skills of VISIBILITIES) {
          const sections: SectionVisibilities = {
            LOCATION: loc,
            SKILLS: skills,
            // Unrelated sections get random values: they must not matter.
            CONTACT: VISIBILITIES[Math.floor(rand() * 3)],
            EXPERIENCE: VISIBILITIES[Math.floor(rand() * 3)],
          };
          const { raw } = rawFor(cap, rand);
          for (const f of gated) raw[f.id] = f.kind === 'text' ? 'visibleprobe' : ['visibleprobe'];
          const ctx = applyContextPolicy(cap, raw as RawFields, sections);
          for (const f of gated) {
            const vis = sections[f.section!]!;
            const present = f.id in ctx.fields;
            if (CAPABILITIES[cap].publishable && vis === 'PRIVATE') expect(present).toBe(false);
            else expect(present).toBe(true);
          }
        }
      }
    }
  });

  it('applies the default visibility when the member never set a section', () => {
    // Defaults: SKILLS PUBLIC, LOCATION MEMBERS: both readable for a publishable capability.
    const ctx = applyContextPolicy(
      'ai_bio',
      { 'profile.skills': ['Editing'], 'profile.county': 'Nairobi' },
      {},
    );
    expect(ctx.fields['profile.skills']).toEqual(['Editing']);
    expect(ctx.fields['profile.county']).toBe('Nairobi');
  });

  it('caps text length and list size', () => {
    const ctx = applyContextPolicy('ai_bio', {
      'profile.headline': 'x'.repeat(5000),
      'profile.skills': Array.from(
        { length: 500 },
        (_, i) => `Skill${String.fromCharCode(97 + (i % 26))}`,
      ),
    });
    expect((ctx.fields['profile.headline'] as string).length).toBeLessThanOrEqual(160);
    expect((ctx.fields['profile.skills'] as string[]).length).toBeLessThanOrEqual(40);
  });

  it('drops empty and wrong-typed values instead of passing them on', () => {
    const ctx = applyContextPolicy('ai_bio', {
      'profile.headline': '   ',
      'profile.skills': 'not-a-list' as unknown as string[],
      'profile.bio': null,
    });
    expect(ctx.fields).toEqual({});
  });
});
