import { Module } from '@nestjs/common';
import { AppConfigService } from '../config/app-config.service';
import { MembershipCoreModule } from '../membership/membership-core.module';
import { AdminAiService } from './admin-ai.service';
import { ContextBuilder } from './context/context-builder.service';
import { AdminAiController, IntelligenceController } from './intelligence.controller';
import { IntelligenceService } from './intelligence.service';
import { AI_PROVIDER, type AiProvider } from './provider/ai-provider';
import { AnthropicProvider } from './provider/anthropic.provider';
import { FakeAiProvider } from './provider/fake.provider';
import { UsageLimitsService } from './usage-limits.service';

/**
 * Picks the provider. A key means the real adapter. No key: dev and test get the labelled fake; staging and production
 * get none, so AI reports itself unavailable instead of pretending (Master Prompt section 12 item 12).
 */
export function selectProvider(config: AppConfigService): AiProvider | null {
  const ai = config.ai;
  if (ai.provider === 'fake') return config.isProduction ? null : new FakeAiProvider();
  if (ai.apiKey) {
    return new AnthropicProvider({
      apiKey: ai.apiKey,
      model: ai.model,
      baseUrl: ai.baseUrl,
      timeoutMs: ai.timeoutMs,
    });
  }
  if (ai.provider === 'anthropic') return null;
  return config.isDeployed ? null : new FakeAiProvider();
}

/** The intelligence layer. Feature modules import this and call `IntelligenceService.run(capability, user, input)`. */
@Module({
  imports: [MembershipCoreModule],
  controllers: [IntelligenceController, AdminAiController],
  providers: [
    {
      provide: AI_PROVIDER,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => selectProvider(config),
    },
    ContextBuilder,
    UsageLimitsService,
    IntelligenceService,
    AdminAiService,
  ],
  exports: [IntelligenceService],
})
export class IntelligenceModule {}
