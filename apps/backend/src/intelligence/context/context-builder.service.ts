import { Injectable } from '@nestjs/common';
import { ApiException } from '../../common/api.exception';
import { PrismaService } from '../../prisma/prisma.service';
import { type CapabilityId } from '../capabilities';
import {
  applyContextPolicy,
  type AiContext,
  type RawFields,
  type SectionVisibilities,
} from './context-policy';

const CATALOGUE_LIMIT = 40;

type Input = Record<string, unknown>;

/**
 * Loads what a capability is allowed to read, for one member, and runs it through `applyContextPolicy`.
 *
 * Read-only by construction: this class only calls `find*`. Columns are chosen with Prisma `select` (never `include`
 * of whole rows), so contact details, identity data, verification evidence and payment data are never even fetched.
 * Ownership and visibility follow the API's rules: a member's own profile and projects only; opportunities only when
 * published; learning content only when published.
 */
@Injectable()
export class ContextBuilder {
  constructor(private readonly prisma: PrismaService) {}

  async build(capability: CapabilityId, userId: string, input: Input): Promise<AiContext> {
    switch (capability) {
      case 'ai_bio':
      case 'ai_onboarding_bio':
        return this.profile(capability, userId);
      case 'ai_project_description':
        return this.project(userId, String(input.projectId));
      case 'opp_ai':
        return this.opportunity(userId, input);
      case 'learn_next':
        return this.learner(userId);
    }
  }

  private async profile(capability: CapabilityId, userId: string): Promise<AiContext> {
    const p = await this.prisma.creativeProfile.findUnique({
      where: { userId },
      select: {
        displayName: true,
        headline: true,
        bio: true,
        county: { select: { name: true } },
        primaryDiscipline: { select: { name: true } },
        specialisations: { select: { specialisation: { select: { name: true } } } },
        skills: { select: { skill: { select: { name: true } } } },
        profileSectionVisibilities: { select: { section: true, visibility: true } },
      },
    });
    // No profile yet (very early onboarding): the capability still works from whatever the caller can ask for.
    const raw: RawFields = p
      ? {
          'profile.displayName': p.displayName,
          'profile.headline': p.headline,
          'profile.bio': p.bio,
          'profile.discipline': p.primaryDiscipline?.name,
          'profile.specialisations': p.specialisations.map((s) => s.specialisation.name),
          'profile.skills': p.skills.map((s) => s.skill.name),
          'profile.county': p.county?.name,
        }
      : {};
    return applyContextPolicy(capability, raw, sectionsOf(p?.profileSectionVisibilities));
  }

  private async project(userId: string, projectId: string): Promise<AiContext> {
    const pr = await this.prisma.project.findFirst({
      // Ownership is part of the query: someone else's project is simply "not found".
      where: { id: projectId, deletedAt: null, profile: { userId } },
      select: {
        title: true,
        role: true,
        description: true,
        discipline: { select: { name: true } },
        skills: { select: { skill: { select: { name: true } } } },
        collaborators: {
          where: { status: 'ACCEPTED' },
          select: {
            name: true,
            user: { select: { creativeProfile: { select: { displayName: true } } } },
          },
        },
      },
    });
    if (!pr) throw ApiException.notFound('We could not find that project.');
    return applyContextPolicy('ai_project_description', {
      'project.title': pr.title,
      'project.role': pr.role,
      'project.description': pr.description,
      'project.discipline': pr.discipline?.name,
      'project.skills': pr.skills.map((s) => s.skill.name),
      // Display name only; nothing else of another member is read.
      'project.collaborators': pr.collaborators
        .map((c) => c.user?.creativeProfile?.displayName ?? c.name ?? '')
        .filter(Boolean),
    });
  }

  private async opportunity(_userId: string, input: Input): Promise<AiContext> {
    const o = await this.prisma.opportunity.findFirst({
      where: { id: String(input.opportunityId), status: 'PUBLISHED' },
      select: {
        title: true,
        type: true,
        summary: true,
        about: true,
        requirements: true,
        benefits: true,
        deadlineAt: true,
        workMode: true,
        county: { select: { name: true } },
        provider: { select: { name: true } },
      },
    });
    if (!o) throw ApiException.notFound('We could not find that opportunity.');
    const gap = (input.gap ?? {}) as { met?: string[]; missing?: string[] };
    return applyContextPolicy('opp_ai', {
      'opportunity.title': o.title,
      'opportunity.type': o.type,
      'opportunity.provider': o.provider.name,
      'opportunity.summary': o.summary,
      'opportunity.about': o.about,
      'opportunity.requirements': strings(o.requirements),
      'opportunity.benefits': strings(o.benefits),
      'opportunity.deadline': o.deadlineAt?.toISOString().slice(0, 10),
      'opportunity.workMode': o.workMode,
      'opportunity.county': o.county?.name,
      'gap.met': gap.met,
      'gap.missing': gap.missing,
    });
  }

  private async learner(userId: string): Promise<AiContext> {
    const [p, content] = await Promise.all([
      this.prisma.creativeProfile.findUnique({
        where: { userId },
        select: {
          primaryDiscipline: { select: { name: true } },
          skills: { select: { skill: { select: { name: true } } } },
          interests: { select: { interest: { select: { name: true } } } },
          developmentAreas: { select: { developmentArea: { select: { name: true } } } },
        },
      }),
      this.prisma.learningContent.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
        take: CATALOGUE_LIMIT,
        select: { id: true, title: true, summary: true, level: true, type: true },
      }),
    ]);
    const refs: Record<string, string> = {};
    const lines = content.map((c, i) => {
      const ref = `C${i + 1}`;
      refs[ref] = c.id;
      return `${ref} | ${c.title} | ${c.type} | ${c.level} | ${c.summary}`;
    });
    const ctx = applyContextPolicy('learn_next', {
      'learner.discipline': p?.primaryDiscipline?.name,
      'learner.skills': p?.skills.map((s) => s.skill.name),
      'learner.interests': p?.interests.map((s) => s.interest.name),
      'learner.developmentAreas': p?.developmentAreas.map((s) => s.developmentArea.name),
      catalogue: lines,
    });
    // Scrubbing must not drop catalogue lines silently in a way that breaks references: keep only refs still present.
    const present = new Set(
      (ctx.fields.catalogue as string[] | undefined)?.map((l) => l.split(' | ')[0]) ?? [],
    );
    ctx.refs = Object.fromEntries(Object.entries(refs).filter(([k]) => present.has(k)));
    return ctx;
  }
}

function sectionsOf(
  rows: Array<{ section: string; visibility: string }> | undefined,
): SectionVisibilities {
  const out: Record<string, string> = {};
  for (const r of rows ?? []) out[r.section] = r.visibility;
  return out as SectionVisibilities;
}

function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}
