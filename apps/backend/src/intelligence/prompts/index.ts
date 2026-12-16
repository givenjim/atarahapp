import { type CapabilityId } from '../capabilities';
import { AI_BIO_V1, AI_ONBOARDING_BIO_V1 } from './bio.v1';
import { LEARN_NEXT_V1 } from './learn.v1';
import { OPP_AI_V1 } from './opportunity.v1';
import { AI_PROJECT_DESCRIPTION_V1 } from './project.v1';
import { type PromptTemplate } from './shared';

/** The live template per capability. To change wording, add a `.v2` file and point here; old versions stay in git. */
export const TEMPLATES: Readonly<Record<CapabilityId, PromptTemplate>> = {
  ai_bio: AI_BIO_V1,
  ai_onboarding_bio: AI_ONBOARDING_BIO_V1,
  ai_project_description: AI_PROJECT_DESCRIPTION_V1,
  opp_ai: OPP_AI_V1,
  learn_next: LEARN_NEXT_V1,
};

export { type PromptTemplate } from './shared';
