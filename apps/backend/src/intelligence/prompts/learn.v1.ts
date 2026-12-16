import { z } from 'zod';
import { COMMON_RULES, listField, renderContext, type PromptTemplate } from './shared';

const LearnOutput = z
  .object({
    recommendations: z
      .array(
        z
          .object({
            ref: z.string().regex(/^C\d{1,3}$/),
            reason: z.string().trim().min(5).max(200),
          })
          .strict(),
      )
      .max(5),
  })
  .strict();

export const LEARN_NEXT_V1: PromptTemplate = {
  capability: 'learn_next',
  version: 'learn_next@1',
  system:
    `${COMMON_RULES}\n` +
    'Recommend only items from the catalogue, by their reference (C1, C2, ...). Never recommend anything that is not listed. ' +
    "Give each a one-sentence reason tied to the member's discipline, skills or interests.",
  output: LearnOutput,
  schemaName: 'learning_recommendations',
  maxTokens: 500,
  render: (ctx) =>
    [
      'Choose up to 3 catalogue items this member should learn next, most useful first.',
      renderContext(ctx),
    ].join('\n\n'),
  fixture: (ctx) => ({
    recommendations: listField(ctx, 'catalogue')
      .slice(0, 3)
      .map((l) => ({ ref: l.split(' | ')[0], reason: 'A good next step for your discipline.' })),
  }),
  /** References must exist in the catalogue we sent; the model never supplies real ids. */
  finalise: (output, ctx) => {
    const refs = ctx.refs ?? {};
    const rec = (output as z.infer<typeof LearnOutput>).recommendations;
    if (rec.some((r) => !(r.ref in refs))) return null;
    return { recommendations: rec.map((r) => ({ contentId: refs[r.ref], reason: r.reason })) };
  },
};
