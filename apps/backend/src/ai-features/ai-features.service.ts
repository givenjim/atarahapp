import { Injectable } from '@nestjs/common';
import { type Prisma } from '@prisma/client';
import { createHash } from 'node:crypto';
import { AnalyticsService } from '../analytics/analytics.service';
import { ApiException } from '../common/api.exception';
import { MAX_BIO } from '../creative/creative.dto';
import { CreativeProfileService } from '../creative/creative-profile.service';
import { type AiTone, type CapabilityId } from '../intelligence/capabilities';
import { IntelligenceService, type AiRunResult } from '../intelligence/intelligence.service';
import { moderateInputLocal } from '../intelligence/moderation';
import { openWhere } from '../opportunities/opportunity-views.service';
import { RuleEngineService } from '../opportunities/rule-engine.service';
import { type ProfileGap, type RuleResult } from '../opportunities/opportunity-rules';
import { PrismaService } from '../prisma/prisma.service';
import {
  type AppliedBioDto,
  type AppliedProjectDescriptionDto,
  type BioSuggestionDto,
  type ChecklistItemDto,
  type LearnNextDto,
  type OppExplanationDto,
  type OppGapItemDto,
  type OppPointDto,
  type PrepareResultDto,
  type ProjectSuggestionDto,
} from './ai-features.dto';

const MAX_PROJECT_DESCRIPTION = 2000;
const MAX_ITEMS = 40;

/** Rule labels go to the model inside the input schema limits (1 to 160 characters). */
const forModel = (label: string): string => label.replace(/\s+/g, ' ').trim().slice(0, 160);

const meta = (r: AiRunResult) => ({
  aiAssisted: true as const,
  applied: false as const,
  testMode: r.testMode,
  interactionId: r.interactionId,
  templateVersion: r.templateVersion,
});

const gapItem = (r: RuleResult): OppGapItemDto => ({
  ruleId: r.id,
  label: r.label,
  detail: r.detail,
  fixLabel: r.fix?.label ?? null,
  fixPath: r.fix?.path ?? null,
});

/** Stable id for an AI-suggested checklist line, so repeating "Help me prepare" does not duplicate it. */
const aiItemId = (text: string): string =>
  `ai-${createHash('sha1').update(text.trim().toLowerCase()).digest('hex').slice(0, 12)}`;

/**
 * Contextual AI features (P3-M2). Every "generate" call goes through `IntelligenceService.run`, which only drafts text.
 * Writing to the member's data happens only in the explicit `apply*` methods below, each a separate member action that
 * re-validates the text, writes it for the member's own record, and sets the AI-assisted mark.
 */
@Injectable()
export class AiFeaturesService {
  constructor(
    private readonly ai: IntelligenceService,
    private readonly prisma: PrismaService,
    private readonly rules: RuleEngineService,
    private readonly profiles: CreativeProfileService,
    private readonly analytics: AnalyticsService,
  ) {}

  private generated(capability: CapabilityId, r: AiRunResult, userId: string): void {
    this.analytics.track('ai_suggestion_generated', { capability, testMode: r.testMode }, userId);
  }

  // ---- bio -----------------------------------------------------------------------------------------------------

  async suggestBio(
    userId: string,
    capability: 'ai_bio' | 'ai_onboarding_bio',
    tone: AiTone | undefined,
  ): Promise<BioSuggestionDto> {
    const toneUsed: AiTone = tone ?? (capability === 'ai_bio' ? 'professional' : 'warm');
    const profile = await this.prisma.creativeProfile.findUnique({
      where: { userId },
      select: { bio: true },
    });
    const run = await this.ai.run(capability, { id: userId }, { tone: toneUsed });
    this.generated(capability, run, userId);
    const out = run.output as { suggestion: string };
    return {
      ...meta(run),
      current: profile?.bio ?? null,
      suggestion: out.suggestion,
      tone: toneUsed,
      maxLength: MAX_BIO,
    };
  }

  /** The member pressed Apply: write the (possibly edited) text as their bio and record `bioAiAssisted = true`. */
  async applyBio(userId: string, text: string): Promise<AppliedBioDto> {
    const bio = this.cleanText(text, MAX_BIO, `Keep your bio to ${MAX_BIO} characters.`, 'text');
    const profile = await this.prisma.creativeProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) throw ApiException.notFound('Create your profile first.');
    await this.prisma.creativeProfile.update({
      where: { id: profile.id },
      data: { bio, bioAiAssisted: true },
    });
    await this.profiles.refreshCompletion(profile.id);
    this.analytics.track('ai_suggestion_applied', { capability: 'ai_bio' }, userId);
    return { bio, aiAssisted: true };
  }

  // ---- project description -------------------------------------------------------------------------------------

  async suggestProjectDescription(
    userId: string,
    projectId: string,
    tone: AiTone | undefined,
  ): Promise<ProjectSuggestionDto> {
    const toneUsed: AiTone = tone ?? 'professional';
    // Ownership is checked by the context builder too; this read also gives the "Current" side of the sheet.
    const project = await this.ownProject(userId, projectId);
    const run = await this.ai.run(
      'ai_project_description',
      { id: userId },
      { projectId, tone: toneUsed },
    );
    this.generated('ai_project_description', run, userId);
    const out = run.output as { description: string };
    return {
      ...meta(run),
      projectId,
      current: project.description,
      suggestion: out.description,
      tone: toneUsed,
    };
  }

  async applyProjectDescription(
    userId: string,
    projectId: string,
    text: string,
  ): Promise<AppliedProjectDescriptionDto> {
    const description = this.cleanText(
      text,
      MAX_PROJECT_DESCRIPTION,
      `Keep the description to ${MAX_PROJECT_DESCRIPTION} characters.`,
      'text',
    );
    await this.ownProject(userId, projectId);
    await this.prisma.project.update({
      where: { id: projectId },
      data: { description, descriptionAiAssisted: true },
    });
    this.analytics.track('ai_suggestion_applied', { capability: 'ai_project_description' }, userId);
    return { projectId, description, aiAssisted: true };
  }

  // ---- opportunity ---------------------------------------------------------------------------------------------

  /** "In plain words": the AI summary plus points computed from the real profile-gap result (never by the model). */
  async explainOpportunity(userId: string, opportunityId: string): Promise<OppExplanationDto> {
    const opp = await this.visibleOpportunity(opportunityId);
    const gap = await this.rules.gap(userId, opportunityId, { refresh: true });
    const met = gap.rules.filter((r) => r.state === 'MET').map((r) => r.label);
    const missing = gap.rules.filter((r) => r.state === 'MISSING');
    const run = await this.ai.run(
      'opp_ai',
      { id: userId },
      {
        opportunityId,
        gap: {
          met: met.map(forModel).filter(Boolean).slice(0, 12),
          missing: missing
            .map((m) => forModel(m.label))
            .filter(Boolean)
            .slice(0, 12),
        },
      },
    );
    this.generated('opp_ai', run, userId);
    const out = run.output as {
      summary: string;
      keyPoints: string[];
      prepare: string[];
      timing: string;
    };
    return {
      ...meta(run),
      opportunityId,
      summary: out.summary,
      keyPoints: out.keyPoints,
      prepare: out.prepare,
      timing: out.timing,
      points: this.points(gap, missing, opp.deadlineAt, out.timing),
      verdict: gap.verdict,
      met,
      missing: missing.map(gapItem),
    };
  }

  /** The "You likely qualify / Prepare / Timing" lines. Wording comes from the real check; the model adds none. */
  private points(
    gap: ProfileGap,
    missing: RuleResult[],
    deadline: Date | null,
    aiTiming: string,
  ): OppPointDto[] {
    const out: OppPointDto[] = [];
    switch (gap.verdict) {
      case 'READY':
        out.push({
          kind: 'qualify',
          tone: 'good',
          title: 'You likely qualify',
          text: `Your profile meets the ${gap.metCount} requirement${gap.metCount === 1 ? '' : 's'} Atarah can check. The provider decides.`,
        });
        break;
      case 'MISSING':
        out.push({
          kind: 'qualify',
          tone: 'warn',
          title: 'Not quite yet',
          text: `Your profile is missing ${gap.missingCount} requirement${gap.missingCount === 1 ? '' : 's'}${
            gap.blockingMissingCount ? `, ${gap.blockingMissingCount} of them required` : ''
          }.`,
        });
        break;
      case 'UNCHECKED':
        out.push({
          kind: 'qualify',
          tone: 'info',
          title: 'We could not check this',
          text: 'Atarah could not check these requirements against your profile. Read the listing.',
        });
        break;
      default:
        out.push({
          kind: 'qualify',
          tone: 'info',
          title: 'No set requirements',
          text: 'This listing has no requirements Atarah can check. Read it carefully.',
        });
    }
    out.push({
      kind: 'prepare',
      tone: missing.length ? 'warn' : 'good',
      title: 'Prepare',
      text: missing.length
        ? missing.map((m) => m.label).join('; ')
        : 'Nothing is missing from your profile.',
    });
    out.push({
      kind: 'timing',
      tone: 'info',
      title: 'Timing',
      text: deadline
        ? `Closes ${deadline.toISOString().slice(0, 10)}.`
        : aiTiming || 'No deadline is listed.',
    });
    return out;
  }

  /**
   * "Help me prepare": writes a checklist into the member's tracking record for the opportunity (creating a SAVED
   * record if there is none). Missing requirements come from the real check and link to where they are fixed; any
   * preparation ideas the member keeps are added as plain items. Ticked items stay ticked when this is repeated.
   */
  async prepare(
    userId: string,
    opportunityId: string,
    ideas: string[] | undefined,
    now = new Date(),
  ): Promise<PrepareResultDto> {
    await this.visibleOpportunity(opportunityId, now);
    const gap = await this.rules.gap(userId, opportunityId, { refresh: true });
    const missing = gap.rules.filter((r) => r.state === 'MISSING');

    const clean: string[] = [];
    for (const raw of (ideas ?? []).slice(0, 6)) {
      const t = raw.replace(/\s+/g, ' ').trim().slice(0, 240);
      if (!t) continue;
      if (moderateInputLocal(t).length > 0) {
        throw ApiException.validation("We can't use that text. Edit it and try again.", {
          field: 'prepare',
        });
      }
      clean.push(t);
    }

    const existing = await this.prisma.opportunityTracking.findUnique({
      where: { userId_opportunityId: { userId, opportunityId } },
    });
    const old = new Map(this.items(existing?.checklist).map((i) => [i.id, i]));
    const next: ChecklistItemDto[] = [
      ...missing.map((m) => ({
        id: `gap-${m.id}`,
        label: m.label,
        done: old.get(`gap-${m.id}`)?.done ?? false,
        source: 'missing',
        fixLabel: m.fix?.label ?? null,
        fixPath: m.fix?.path ?? null,
      })),
      ...clean.map((t) => ({
        id: aiItemId(t),
        label: t,
        done: old.get(aiItemId(t))?.done ?? false,
        source: 'ai',
        fixLabel: null,
        fixPath: null,
      })),
    ].slice(0, MAX_ITEMS);
    const checklist = next as unknown as Prisma.InputJsonValue;

    if (existing) {
      await this.prisma.opportunityTracking.update({
        where: { id: existing.id },
        data: { checklist },
      });
    } else {
      await this.prisma.opportunityTracking.create({
        data: { userId, opportunityId, status: 'SAVED', savedAt: now, checklist },
      });
    }
    this.analytics.track('ai_prepare_created', {}, userId);
    return { opportunityId, checklist: next };
  }

  // ---- learning ------------------------------------------------------------------------------------------------

  /** Recommendations from the published catalogue only; the intelligence layer maps references back to real ids. */
  async learnNext(userId: string): Promise<LearnNextDto> {
    const run = await this.ai.run('learn_next', { id: userId }, {});
    this.generated('learn_next', run, userId);
    const recs = (run.output as { recommendations: Array<{ contentId: string; reason: string }> })
      .recommendations;
    const rows = await this.prisma.learningContent.findMany({
      // Published only, re-checked here: content unpublished while the model was thinking never reaches the member.
      where: { id: { in: recs.map((r) => r.contentId) }, status: 'PUBLISHED' },
      select: { id: true, title: true, type: true, level: true, summary: true },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    return {
      ...meta(run),
      recommendations: recs.flatMap((r) => {
        const c = byId.get(r.contentId);
        return c
          ? [
              {
                contentId: c.id,
                title: c.title,
                type: c.type,
                level: c.level,
                summary: c.summary,
                reason: r.reason,
              },
            ]
          : [];
      }),
    };
  }

  // ---- helpers -------------------------------------------------------------------------------------------------

  private cleanText(raw: string, max: number, tooLong: string, field: string): string {
    const text = raw.trim();
    if (!text) throw ApiException.validation('There is nothing to apply.', { field });
    if (text.length > max) throw ApiException.validation(tooLong, { field });
    if (moderateInputLocal(text).length > 0) {
      throw ApiException.validation("We can't use that text. Edit it and try again.", { field });
    }
    return text;
  }

  private async ownProject(userId: string, id: string) {
    const p = await this.prisma.project.findFirst({
      where: { id, deletedAt: null, profile: { userId } },
      select: { id: true, description: true },
    });
    if (!p) throw ApiException.notFound('We could not find that project.');
    return p;
  }

  private async visibleOpportunity(id: string, now = new Date()) {
    const o = await this.prisma.opportunity.findFirst({
      where: { id, ...openWhere(now) },
      select: { id: true, deadlineAt: true },
    });
    if (!o) throw ApiException.notFound('We could not find that opportunity.');
    return o;
  }

  private items(v: Prisma.JsonValue | undefined): ChecklistItemDto[] {
    if (!Array.isArray(v)) return [];
    return (v as unknown[]).filter(
      (i): i is ChecklistItemDto =>
        typeof i === 'object' && i !== null && typeof (i as { id?: unknown }).id === 'string',
    );
  }
}
