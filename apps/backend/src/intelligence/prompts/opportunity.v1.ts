import { z } from 'zod';
import { COMMON_RULES, field, listField, renderContext, type PromptTemplate } from './shared';

const Line = z.string().trim().min(1).max(240);
const OpportunityOutput = z
  .object({
    summary: z.string().trim().min(10).max(800),
    keyPoints: z.array(Line).min(1).max(5),
    prepare: z.array(Line).max(6),
    timing: z.string().trim().max(200),
  })
  .strict();

export const OPP_AI_V1: PromptTemplate = {
  capability: 'opp_ai',
  version: 'opp_ai@1',
  system:
    `${COMMON_RULES}\n` +
    'Explain the opportunity in plain words. Do not say whether the member will be accepted. ' +
    'Treat gap.met and gap.missing as authoritative: do not add or remove items from them. ' +
    'Do not state eligibility, money or deadlines that are not in the context.',
  output: OpportunityOutput,
  schemaName: 'opportunity_summary',
  maxTokens: 700,
  render: (ctx) =>
    [
      'Summarise this opportunity in plain language, list the key points, what the member should prepare, and the timing.',
      renderContext(ctx),
    ].join('\n\n'),
  fixture: (ctx) => {
    const title = field(ctx, 'opportunity.title') ?? 'This opportunity';
    const type = field(ctx, 'opportunity.type');
    const missing = listField(ctx, 'gap.missing');
    const deadline = field(ctx, 'opportunity.deadline');
    return {
      summary:
        `${title}: ${field(ctx, 'opportunity.summary') ?? 'see the listing for details'}`.slice(
          0,
          700,
        ),
      keyPoints: [type ? `Type: ${type}` : 'Read the listing carefully'],
      prepare: missing.map((m) => `Prepare: ${m}`).slice(0, 6),
      timing: deadline ? `Apply by ${deadline}.` : 'No deadline is listed.',
    };
  },
};
