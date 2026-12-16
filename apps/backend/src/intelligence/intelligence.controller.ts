import { Body, Controller, Get, HttpCode, Inject, Param, Patch, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { type AuthContext } from '../access/access.types';
import {
  ClientIp,
  CurrentAuth,
  RequestIdParam,
  RequiresPermission,
  RequiresRecentAuth,
} from '../access/decorators';
import { ApiEnvelope } from '../common/api-envelope';
import { AdminAiService } from './admin-ai.service';
import {
  AiFlagDto,
  AiSettingsDto,
  AiStatusDto,
  AiUsageDto,
  AiUsageQueryDto,
  SetAiFlagDto,
  SetAiLimitsDto,
} from './intelligence.dto';
import { IntelligenceService } from './intelligence.service';
import { AI_PROVIDER, type AiProvider } from './provider/ai-provider';

/**
 * Member-facing AI status. The feature endpoints (improve bio, describe project, ...) arrive with P3-M2 and call
 * `IntelligenceService.run`; this one only says what may be offered and how much of the monthly allowance is left.
 */
@ApiTags('AI')
@ApiBearerAuth('access-token')
@Controller('ai')
export class IntelligenceController {
  constructor(private readonly ai: IntelligenceService) {}

  @ApiEnvelope(AiStatusDto)
  @Get('status')
  async status(@CurrentAuth() auth: AuthContext): Promise<AiStatusDto> {
    const [capabilities, quota] = await Promise.all([this.ai.status(), this.ai.quota(auth.userId)]);
    return { capabilities, quota };
  }
}

/** AI console under /api/v1/admin/ai. Needs `ai.configure`; changes also need a fresh authenticator code. */
@ApiTags('Admin AI')
@ApiBearerAuth('access-token')
@Controller('admin/ai')
export class AdminAiController {
  constructor(
    private readonly admin: AdminAiService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider | null,
  ) {}

  @RequiresPermission('admin.access', 'ai.configure')
  @ApiEnvelope(AiSettingsDto)
  @Get('settings')
  settings() {
    return this.admin.getSettings(this.provider);
  }

  @RequiresPermission('admin.access', 'ai.configure')
  @RequiresRecentAuth()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiEnvelope(AiFlagDto)
  @Patch('flags/:key')
  async setFlag(
    @CurrentAuth() auth: AuthContext,
    @Param('key') key: string,
    @Body() dto: SetAiFlagDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    await this.admin.setFlag(key.slice(0, 80), dto.enabled, { id: auth.userId, ip, requestId });
    const s = await this.admin.getSettings(this.provider);
    return s.flags.find((f) => f.key === key)!;
  }

  @RequiresPermission('admin.access', 'ai.configure')
  @RequiresRecentAuth()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AiSettingsDto)
  @Put('limits')
  async setLimits(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: SetAiLimitsDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    await this.admin.setLimits(dto, { id: auth.userId, ip, requestId });
    return this.admin.getSettings(this.provider);
  }

  /** Aggregates only: counts, tokens and latency. Members' prompts and outputs are not stored and cannot be read. */
  @RequiresPermission('admin.access', 'ai.configure')
  @ApiEnvelope(AiUsageDto)
  @Get('usage')
  usage(@Query() q: AiUsageQueryDto) {
    return this.admin.usage(q);
  }
}
