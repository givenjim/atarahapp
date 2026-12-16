import { z } from 'zod';
import { type AiTone } from '../capabilities';
import {
  COMMON_RULES,
  field,
  listField,
  renderContext,
  TONE_GUIDE,
  type PromptTemplate,
} from './shared';

const ProjectOutput = z.object({ description: z.string().trim().min(10).max(1000) }).strict();

export const AI_PROJECT_DESCRIPTION_V1: PromptTemplate = {
  capability: 'ai_project_description',
  version: 'ai_project_description@1',
  system: `${COMMON_RULES}\nReturn only the requested structure.`,
  output: ProjectOutput,
  schemaName: 'project_description',
  maxTokens: 500,
  render: (ctx, input) =>
    [
      "Draft a short portfolio description of this project (what it was, the member's role, what skills it shows). If a draft exists, improve it without changing facts. The member will edit it before saving.",
      TONE_GUIDE[(input.tone as AiTone) ?? 'professional'],
      renderContext(ctx),
    ].join('\n\n'),
  fixture: (ctx) => {
    const title = field(ctx, 'project.title') ?? 'This project';
    const role = field(ctx, 'project.role');
    const skills = listField(ctx, 'project.skills').slice(0, 3);
    const collab = listField(ctx, 'project.collaborators');
    return {
      description:
        `${title}${role ? `, where I worked as ${role}` : ''}.` +
        (skills.length ? ` It drew on ${skills.join(', ')}.` : '') +
        (collab.length ? ` Created with ${collab.join(', ')}.` : ''),
    };
  },
};
