import { z } from 'zod';

/**
 * Every AI capability (Master Prompt P3-M1). A capability is on only when the master flag `ai-assist` AND its own flag
 * are on. Feature milestones (P3-M2) add endpoints that call `IntelligenceService.run(<id>, user, input)`; they never
 * talk to a provider, build prompts or read member data for AI themselves.
 */
export const CAPABILITY_IDS = [
  'ai_bio',
  'ai_onboarding_bio',
  'ai_project_description',
  'opp_ai',
  'learn_next',
] as const;
export type CapabilityId = (typeof CAPABILITY_IDS)[number];

export const MASTER_FLAG = 'ai-assist';

export const isCapabilityId = (v: unknown): v is CapabilityId =>
  typeof v === 'string' && (CAPABILITY_IDS as readonly string[]).includes(v);

const Tone = z.enum(['professional', 'warm', 'short']);
export type AiTone = z.infer<typeof Tone>;

const Uuid = z.string().uuid();
const ShortList = z.array(z.string().trim().min(1).max(160)).max(12);

/** What the caller supplies. Free text here is moderated and scrubbed like any other context. */
export const INPUT_SCHEMAS = {
  ai_bio: z.object({ tone: Tone.default('professional') }).strict(),
  ai_onboarding_bio: z.object({ tone: Tone.default('warm') }).strict(),
  ai_project_description: z
    .object({ projectId: Uuid, tone: Tone.default('professional') })
    .strict(),
  opp_ai: z
    .object({
      opportunityId: Uuid,
      /** Computed by the backend's profile-gap service, never by the model: what the member meets and lacks. */
      gap: z.object({ met: ShortList.default([]), missing: ShortList.default([]) }).optional(),
    })
    .strict(),
  learn_next: z.object({}).strict(),
} as const satisfies Record<CapabilityId, z.ZodType>;

export type CapabilityInput<C extends CapabilityId> = z.input<(typeof INPUT_SCHEMAS)[C]>;

export interface CapabilityDef {
  id: CapabilityId;
  label: string;
  /** Feature flag that switches just this capability. */
  flag: string;
  /**
   * True when the output is meant to be published on the member's profile or portfolio. Fields from a section the
   * member set to PRIVATE are then withheld from the model so they cannot surface in public text.
   */
  publishable: boolean;
}

export const CAPABILITIES: Readonly<Record<CapabilityId, CapabilityDef>> = {
  ai_bio: { id: 'ai_bio', label: 'Improve my bio', flag: 'ai-bio', publishable: true },
  ai_onboarding_bio: {
    id: 'ai_onboarding_bio',
    label: 'Help me write this (onboarding bio)',
    flag: 'ai-bio',
    publishable: true,
  },
  ai_project_description: {
    id: 'ai_project_description',
    label: 'Help describe this (project)',
    flag: 'ai-project-description',
    publishable: true,
  },
  opp_ai: {
    id: 'opp_ai',
    label: 'Help me understand this (opportunity)',
    flag: 'ai-opportunity-summary',
    publishable: false,
  },
  learn_next: {
    id: 'learn_next',
    label: 'What should I learn next?',
    flag: 'ai-learning-recommendations',
    publishable: false,
  },
};

/** Every flag the AI console may switch. */
export const AI_FLAG_KEYS: readonly string[] = [
  MASTER_FLAG,
  ...Array.from(new Set(CAPABILITY_IDS.map((c) => CAPABILITIES[c].flag))),
];

export const UNAVAILABLE_MESSAGE = "AI help isn't available right now. Your work is unchanged.";
