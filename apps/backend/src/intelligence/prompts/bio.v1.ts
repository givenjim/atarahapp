import { z } from 'zod';
import { MAX_BIO } from '../../creative/creative.dto';
import { type AiTone } from '../capabilities';
import {
  COMMON_RULES,
  field,
  listField,
  renderContext,
  TONE_GUIDE,
  type PromptTemplate,
} from './shared';

const BioOutput = z.object({ suggestion: z.string().trim().min(10).max(MAX_BIO) }).strict();

const toneOf = (input: Record<string, unknown>): AiTone => (input.tone as AiTone) ?? 'professional';

/** The profile bio holds at most MAX_BIO characters, so a suggestion must fit or Apply would be refused. */
const fit = (text: string): string => {
  if (text.length <= MAX_BIO) return text;
  const cut = text.slice(0, MAX_BIO - 1);
  const at = cut.lastIndexOf(' ');
  return `${(at > 40 ? cut.slice(0, at) : cut).replace(/[ ,;:]+$/, '')}.`;
};

const fixture: PromptTemplate['fixture'] = (ctx, input) => {
  const name = field(ctx, 'profile.displayName') ?? 'This creative';
  const discipline = field(ctx, 'profile.discipline') ?? 'creative';
  const skills = listField(ctx, 'profile.skills').slice(0, 3);
  const county = field(ctx, 'profile.county');
  const tone = toneOf(input);
  const base = `${name} is a ${discipline.toLowerCase()}${county ? ` based in ${county}` : ''}.`;
  const extra = skills.length ? ` Skills include ${skills.join(', ')}.` : '';
  const suggestion =
    tone === 'short'
      ? base
      : tone === 'warm'
        ? `${base}${extra} Always happy to collaborate on new work.`
        : `${base}${extra} Focused on clear, dependable creative work.`;
  return { suggestion: fit(suggestion) };
};

const render: PromptTemplate['render'] = (ctx, input) =>
  [
    'Write a bio the member can use on their Atarah profile, in the first person unless the existing bio uses the third.',
    'If an existing bio is present, improve it without changing facts.',
    TONE_GUIDE[toneOf(input)],
    `Hard limit: ${MAX_BIO} characters in total, so keep it to one or two sentences.`,
    renderContext(ctx),
  ].join('\n\n');

const base = {
  system: `${COMMON_RULES}\nReturn only the requested structure.`,
  output: BioOutput,
  schemaName: 'bio_suggestion',
  maxTokens: 400,
  render,
  fixture,
};

export const AI_BIO_V1: PromptTemplate = { ...base, capability: 'ai_bio', version: 'ai_bio@1' };
export const AI_ONBOARDING_BIO_V1: PromptTemplate = {
  ...base,
  capability: 'ai_onboarding_bio',
  version: 'ai_onboarding_bio@1',
};
