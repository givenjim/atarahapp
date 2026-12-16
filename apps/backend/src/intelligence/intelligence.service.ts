import { Inject, Injectable, Logger } from '@nestjs/common';
import { type AiOutcome } from '@prisma/client';
import { z } from 'zod';
import { ApiException } from '../common/api.exception';
import { ErrorCode } from '../common/error-codes';
import { AppConfigService } from '../config/app-config.service';
import { FeatureFlagService } from '../feature-flags/feature-flag.service';
import { PlatformSettingsService } from '../feature-flags/platform-settings.service';
import { MembershipService } from '../membership/membership.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CAPABILITIES,
  INPUT_SCHEMAS,
  MASTER_FLAG,
  UNAVAILABLE_MESSAGE,
  type CapabilityId,
  type CapabilityInput,
} from './capabilities';
import { contextText } from './context/context-policy';
import { ContextBuilder } from './context/context-builder.service';
import { moderateInputLocal, moderateOutputLocal, stringLeaves } from './moderation';
import { TEMPLATES } from './prompts';
import {
  AI_PROVIDER,
  AiProviderError,
  AiRefusalError,
  type AiProvider,
  type AiUsage,
} from './provider/ai-provider';
import {
  AiLimitError,
  SETTING_KEYS,
  UsageLimitsService,
  type AiPlan,
} from './usage-limits.service';

const DEBUG_RETENTION_DAYS = 7;

/** What a feature module gets back. Nothing has been written anywhere: Apply is the member's own, separate action. */
export interface AiRunResult<T = unknown> {
  capability: CapabilityId;
  /** Schema-validated, moderated output. Shape depends on the capability's template. */
  output: T;
  templateVersion: string;
  /** True when the fake provider answered: the app must label it "AI preview (test mode)". */
  testMode: boolean;
  interactionId: string;
  /** Always true: label the output "AI-assisted"; when the member applies it, record `aiAssisted = true`. */
  aiAssisted: true;
  /** Always false. `run` never writes member data; applying is a separate explicit call in the owning module. */
  applied: false;
}

export interface AiCapabilityStatus {
  id: CapabilityId;
  label: string;
  available: boolean;
  testMode: boolean;
}

/**
 * The single entry point for AI (Master Prompt P3-M1). Order of every call:
 * flags (master + capability) -> provider present -> rate limits and monthly cap -> context (allowlisted, ownership and
 * visibility checked) -> input moderation -> provider -> schema validation -> output moderation -> log (metadata only).
 * Every failure leaves the member's data untouched and surfaces "AI help isn't available right now. Your work is
 * unchanged." (or a limit / moderation message). This service has no write access to member data by design: it calls
 * `find*` and `aiInteraction.create` only (enforced by a source-scan test).
 */
@Injectable()
export class IntelligenceService {
  private readonly logger = new Logger(IntelligenceService.name);

  constructor(
    private readonly flags: FeatureFlagService,
    private readonly settings: PlatformSettingsService,
    private readonly limits: UsageLimitsService,
    private readonly contexts: ContextBuilder,
    private readonly membership: MembershipService,
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider | null,
  ) {}

  async run<C extends CapabilityId>(
    capability: C,
    user: { id: string },
    input: CapabilityInput<C>,
  ): Promise<AiRunResult> {
    const def = CAPABILITIES[capability];
    const template = TEMPLATES[capability];
    const parsed = INPUT_SCHEMAS[capability].safeParse(input);
    if (!parsed.success) {
      throw ApiException.validation('That request is not valid.', {
        issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    const clean = parsed.data as Record<string, unknown>;
    const started = Date.now();
    const base = {
      userId: user.id,
      capability,
      templateVersion: template.version,
      provider: this.provider?.name ?? 'none',
      model: this.provider?.model ?? 'none',
      testMode: this.provider?.isFake ?? false,
    };
    const plan = await this.planOf(user.id);
    const usage: AiUsage = { inputTokens: 0, outputTokens: 0 };
    const finish = (outcome: AiOutcome, extra: { prompt?: string; output?: unknown } = {}) =>
      this.record({
        ...base,
        plan,
        outcome,
        usage,
        latencyMs: Date.now() - started,
        ...extra,
      });
    const fail = async (outcome: AiOutcome, error: ApiException): Promise<never> => {
      await finish(outcome);
      throw error;
    };

    // 1. Switches. Master flag and the capability's own flag must both be on.
    const [master, own] = await Promise.all([
      this.flags.isEnabled(MASTER_FLAG),
      this.flags.isEnabled(def.flag),
    ]);
    if (!master || !own) {
      return fail('DISABLED', unavailable('DISABLED'));
    }
    const provider = this.provider;
    if (!provider) return fail('PROVIDER_ERROR', unavailable('NO_PROVIDER'));

    // 2. Limits (this attempt is counted even if it later fails, so a loop cannot hammer the provider).
    try {
      await this.limits.consume(user.id, plan);
    } catch (err) {
      if (err instanceof AiLimitError) {
        return fail(
          err.reason === 'MONTHLY_CAP' ? 'CAP_REACHED' : 'RATE_LIMITED',
          limitError(err, plan),
        );
      }
      throw err;
    }

    // 3. Context: allowlisted fields only, through ownership and visibility rules. Throws 404 for what is not theirs.
    const ctx = await this.contexts.build(capability, user.id, clean);

    // 4. Input moderation: local floor, then the provider's classifier.
    const inputText = contextText(ctx);
    if (moderateInputLocal(inputText).length > 0) {
      return fail('MODERATED_INPUT', moderated());
    }
    try {
      if (inputText.trim()) {
        const verdict = await provider.moderate(inputText);
        addUsage(usage, verdict.usage);
        if (verdict.flagged) return fail('MODERATED_INPUT', moderated());
      }
    } catch (err) {
      return fail(...providerFailure(err));
    }

    // 5. The model call, with a forced structured output.
    const prompt = template.render(ctx, clean);
    let data: unknown;
    try {
      const res = await provider.structuredOutput({
        system: template.system,
        prompt,
        maxTokens: template.maxTokens,
        schemaName: template.schemaName,
        jsonSchema: z.toJSONSchema(template.output) as Record<string, unknown>,
        fixture: provider.isFake ? template.fixture(ctx, clean) : undefined,
      });
      addUsage(usage, res.usage);
      data = res.data;
    } catch (err) {
      return fail(...providerFailure(err));
    }

    // 6. Schema validation, then capability-specific checks (e.g. recommendations must exist in the catalogue).
    const valid = template.output.safeParse(data);
    if (!valid.success) {
      this.logger.warn(`AI output failed validation for ${capability} (${template.version})`);
      return fail('INVALID_OUTPUT', unavailable('INVALID_OUTPUT'));
    }
    const output = template.finalise ? template.finalise(valid.data, ctx) : valid.data;
    if (output === null || output === undefined)
      return fail('INVALID_OUTPUT', unavailable('INVALID_OUTPUT'));

    // 7. Output moderation.
    const outText = stringLeaves(valid.data).join('\n');
    if (moderateOutputLocal(outText).length > 0)
      return fail('MODERATED_OUTPUT', unavailable('MODERATED_OUTPUT'));
    try {
      const verdict = await provider.moderate(outText);
      addUsage(usage, verdict.usage);
      if (verdict.flagged) return fail('MODERATED_OUTPUT', unavailable('MODERATED_OUTPUT'));
    } catch (err) {
      return fail(...providerFailure(err));
    }

    const id = await finish('OK', { prompt, output });
    return {
      capability,
      output,
      templateVersion: template.version,
      testMode: provider.isFake,
      interactionId: id,
      aiAssisted: true,
      applied: false,
    };
  }

  /** Which capabilities the app may offer right now (flags + provider), for building entry points. */
  async status(): Promise<AiCapabilityStatus[]> {
    const master = await this.flags.isEnabled(MASTER_FLAG);
    const out: AiCapabilityStatus[] = [];
    for (const def of Object.values(CAPABILITIES)) {
      const on = master && (await this.flags.isEnabled(def.flag));
      out.push({
        id: def.id,
        label: def.label,
        available: on && this.provider !== null,
        testMode: this.provider?.isFake ?? false,
      });
    }
    return out;
  }

  /** The member's usage this month against their plan cap. */
  async quota(userId: string): Promise<{ plan: AiPlan; used: number; cap: number }> {
    const [plan, limits, used] = await Promise.all([
      this.planOf(userId),
      this.limits.limits(),
      this.limits.usedThisMonth(userId),
    ]);
    return { plan, used, cap: this.limits.capFor(limits, plan) };
  }

  private async planOf(userId: string): Promise<AiPlan> {
    try {
      return (await this.membership.current(userId)).entitled ? 'PRO' : 'FREE';
    } catch {
      return 'FREE';
    }
  }

  /** Writes the usage row. Metadata only; prompt and output are kept solely for the opt-in 7-day dev debug window. */
  private async record(row: {
    userId: string;
    capability: CapabilityId;
    templateVersion: string;
    provider: string;
    model: string;
    testMode: boolean;
    plan: AiPlan;
    outcome: AiOutcome;
    usage: AiUsage;
    latencyMs: number;
    prompt?: string;
    output?: unknown;
  }): Promise<string> {
    try {
      const debug =
        this.config.environment === 'dev' &&
        (await this.settings.get<boolean>(SETTING_KEYS.debugRetention, false)) === true;
      const created = await this.prisma.aiInteraction.create({
        data: {
          userId: row.userId,
          capability: row.capability,
          templateVersion: row.templateVersion,
          provider: row.provider,
          model: row.model,
          testMode: row.testMode,
          plan: row.plan,
          inputTokens: row.usage.inputTokens,
          outputTokens: row.usage.outputTokens,
          latencyMs: row.latencyMs,
          outcome: row.outcome,
          ...(debug
            ? {
                debugPrompt: row.prompt ?? null,
                debugOutput: row.output === undefined ? null : JSON.stringify(row.output),
                debugExpiresAt: new Date(Date.now() + DEBUG_RETENTION_DAYS * 86_400_000),
              }
            : {}),
        },
        select: { id: true },
      });
      if (debug) void this.purgeDebug();
      return created.id;
    } catch (err) {
      // Logging must never turn a good answer into an error.
      this.logger.warn(`Could not record AI usage: ${(err as Error).message}`);
      return '00000000-0000-0000-0000-000000000000';
    }
  }

  /** Clears expired debug copies. Cheap; called after a debug write and available to a scheduled job. */
  async purgeDebug(now = new Date()): Promise<number> {
    const res = await this.prisma.aiInteraction.updateMany({
      where: { debugExpiresAt: { lte: now } },
      data: { debugPrompt: null, debugOutput: null, debugExpiresAt: null },
    });
    return res.count;
  }
}

const addUsage = (total: AiUsage, add: AiUsage): void => {
  total.inputTokens += add.inputTokens;
  total.outputTokens += add.outputTokens;
};

function unavailable(reason: string): ApiException {
  return ApiException.external(UNAVAILABLE_MESSAGE, { reason });
}

function moderated(): ApiException {
  return ApiException.validation("We can't help with that text. Edit it and try again.", {
    reason: 'MODERATED_INPUT',
  });
}

function limitError(err: AiLimitError, plan: AiPlan): ApiException {
  const message =
    err.reason === 'MONTHLY_CAP'
      ? "You've used this month's AI help. It resets on the 1st."
      : 'AI help is busy. Please try again in a minute.';
  return new ApiException(ErrorCode.RATE_LIMITED, message, 429, {
    reason: err.reason,
    plan,
    ...(err.retryAfterSeconds ? { retryAfterSeconds: err.retryAfterSeconds } : {}),
  });
}

function providerFailure(err: unknown): [AiOutcome, ApiException] {
  if (err instanceof AiRefusalError) return ['REFUSED', unavailable('REFUSED')];
  if (err instanceof AiProviderError) return ['PROVIDER_ERROR', unavailable('PROVIDER_ERROR')];
  return ['PROVIDER_ERROR', unavailable('PROVIDER_ERROR')];
}
