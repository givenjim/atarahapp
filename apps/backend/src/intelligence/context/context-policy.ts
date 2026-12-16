import { type ProfileSection, type Visibility } from '@prisma/client';
import { DEFAULT_VISIBILITY } from '../../creative/sections';
import { CAPABILITIES, type CapabilityId } from '../capabilities';
import { scrubText } from '../moderation';

/**
 * The context builder's rules, as pure functions so they can be tested exhaustively without a database.
 *
 * Each capability lists exactly the fields it may read (`ALLOWLIST`). A loader fetches only those columns through
 * Prisma `select`; `applyContextPolicy` then drops anything not listed, withholds fields from a section the member
 * set to PRIVATE when the output is publishable, scrubs contact details out of free text and caps lengths. There is
 * no allowlist entry for contact details, identity documents, verification evidence, payment data or other members'
 * private data, and none can be added without changing this file and its tests.
 */
export interface FieldSpec {
  /** Stable field id used in prompts, e.g. `profile.headline`. */
  id: string;
  kind: 'text' | 'list';
  /** Character cap per text value (or per list item). */
  max: number;
  /** Profile section whose visibility gates this field for publishable capabilities. */
  section?: ProfileSection;
}

const text = (id: string, max = 600, section?: ProfileSection): FieldSpec => ({
  id,
  kind: 'text',
  max,
  section,
});
const list = (id: string, max = 120, section?: ProfileSection): FieldSpec => ({
  id,
  kind: 'list',
  max,
  section,
});

export const ALLOWLIST: Readonly<Record<CapabilityId, readonly FieldSpec[]>> = {
  ai_bio: [
    text('profile.displayName', 80),
    text('profile.headline', 160),
    text('profile.bio', 1200),
    text('profile.discipline', 80),
    list('profile.specialisations', 80),
    list('profile.skills', 60, 'SKILLS'),
    text('profile.county', 60, 'LOCATION'),
  ],
  ai_onboarding_bio: [
    text('profile.displayName', 80),
    text('profile.discipline', 80),
    list('profile.specialisations', 80),
    list('profile.skills', 60, 'SKILLS'),
    text('profile.county', 60, 'LOCATION'),
  ],
  ai_project_description: [
    text('project.title', 160),
    text('project.role', 120),
    text('project.discipline', 80),
    text('project.description', 1200),
    list('project.skills', 60),
    list('project.collaborators', 80),
  ],
  opp_ai: [
    text('opportunity.title', 200),
    text('opportunity.type', 40),
    text('opportunity.provider', 120),
    text('opportunity.summary', 600),
    text('opportunity.about', 2500),
    list('opportunity.requirements', 240),
    list('opportunity.benefits', 240),
    text('opportunity.deadline', 40),
    text('opportunity.workMode', 40),
    text('opportunity.county', 60),
    list('gap.met', 160),
    list('gap.missing', 160),
  ],
  learn_next: [
    text('learner.discipline', 80),
    list('learner.skills', 60),
    list('learner.interests', 60),
    list('learner.developmentAreas', 60),
    list('catalogue', 360),
  ],
};

export type RawValue = string | string[] | null | undefined;
export type RawFields = Readonly<Record<string, RawValue>>;
export type SectionVisibilities = Partial<Record<ProfileSection, Visibility>>;

export interface AiContext {
  capability: CapabilityId;
  /** Only allowlisted, scrubbed, capped values. Safe to render into a prompt. */
  fields: Record<string, string | string[]>;
  /** Server-side only, never rendered: short reference (e.g. `C3`) to the real id, so ids never pass through a model. */
  refs?: Record<string, string>;
}

const MAX_LIST_ITEMS = 40;

export const effectiveVisibility = (
  section: ProfileSection,
  explicit: SectionVisibilities,
): Visibility => explicit[section] ?? DEFAULT_VISIBILITY[section];

const clean = (v: string, max: number): string =>
  scrubText(v).replace(/\s+/g, ' ').trim().slice(0, max);

export function applyContextPolicy(
  capability: CapabilityId,
  raw: RawFields,
  sections: SectionVisibilities = {},
): AiContext {
  const publishable = CAPABILITIES[capability].publishable;
  const fields: Record<string, string | string[]> = {};
  for (const spec of ALLOWLIST[capability]) {
    if (publishable && spec.section && effectiveVisibility(spec.section, sections) === 'PRIVATE') {
      continue;
    }
    const value = raw[spec.id];
    if (value === null || value === undefined) continue;
    if (spec.kind === 'text') {
      if (typeof value !== 'string') continue;
      const v = clean(value, spec.max);
      if (v) fields[spec.id] = v;
    } else {
      if (!Array.isArray(value)) continue;
      const items = value
        .filter((x): x is string => typeof x === 'string')
        .map((x) => clean(x, spec.max))
        .filter(Boolean)
        .slice(0, MAX_LIST_ITEMS);
      if (items.length) fields[spec.id] = items;
    }
  }
  return { capability, fields };
}

/** Every string that ended up in a context, for moderation and leak checks. */
export function contextText(ctx: AiContext): string {
  return Object.values(ctx.fields)
    .flatMap((v) => (Array.isArray(v) ? v : [v]))
    .join('\n');
}
