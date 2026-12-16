import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsISO8601, IsOptional, Max, Min } from 'class-validator';
import { CAPABILITY_IDS } from './capabilities';

// ---- member ----

export class AiCapabilityStatusDto {
  @ApiProperty({ enum: CAPABILITY_IDS }) id!: string;
  @ApiProperty() label!: string;
  @ApiProperty({ description: 'Flags on and a provider configured: the entry point may be shown.' })
  available!: boolean;
  @ApiProperty({
    description: 'True when the fake provider answers: label output "AI preview (test mode)".',
  })
  testMode!: boolean;
}

export class AiQuotaDto {
  @ApiProperty({ enum: ['FREE', 'PRO'] }) plan!: string;
  @ApiProperty({ description: 'AI requests used this calendar month (UTC).' }) used!: number;
  @ApiProperty({ description: 'Monthly cap for the plan.' }) cap!: number;
}

export class AiStatusDto {
  @ApiProperty({ type: [AiCapabilityStatusDto] }) capabilities!: AiCapabilityStatusDto[];
  @ApiProperty({ type: AiQuotaDto }) quota!: AiQuotaDto;
}

// ---- admin ----

export class AiFlagDto {
  @ApiProperty({ example: 'ai-bio' }) key!: string;
  @ApiProperty() description!: string;
  @ApiProperty() enabled!: boolean;
  @ApiProperty({ type: [String], description: 'Capability ids switched by this flag.' })
  capabilities!: string[];
}

export class AiProviderInfoDto {
  @ApiProperty({ enum: ['anthropic', 'fake', 'none'] }) active!: string;
  @ApiProperty() model!: string;
  @ApiProperty({
    description:
      'A real provider key is present in the secret store (the key itself is never shown).',
  })
  keyConfigured!: boolean;
  @ApiProperty({
    description: 'Setting `ai.provider.reference`: which adapter the owner selected.',
  })
  reference!: string;
  @ApiProperty({ description: 'The fake provider is answering (dev/test only).' })
  testMode!: boolean;
}

export class AiLimitsDto {
  @ApiProperty() userPerMinute!: number;
  @ApiProperty() globalPerMinute!: number;
  @ApiProperty() monthlyCapFree!: number;
  @ApiProperty() monthlyCapPro!: number;
  @ApiProperty({ description: 'Debug copies kept 7 days. Honoured in dev only.' })
  debugRetention!: boolean;
  @ApiProperty({ description: 'Debug retention is actually in effect (dev and switched on).' })
  debugRetentionEffective!: boolean;
}

export class AiSettingsDto {
  @ApiProperty({ type: AiProviderInfoDto }) provider!: AiProviderInfoDto;
  @ApiProperty({ type: [AiFlagDto] }) flags!: AiFlagDto[];
  @ApiProperty({ type: AiLimitsDto }) limits!: AiLimitsDto;
}

export class SetAiLimitsDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 120 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(120)
  userPerMinute?: number;
  @ApiPropertyOptional({ minimum: 1, maximum: 10000 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  globalPerMinute?: number;
  @ApiPropertyOptional({ minimum: 0, maximum: 100000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  monthlyCapFree?: number;
  @ApiPropertyOptional({ minimum: 0, maximum: 100000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  monthlyCapPro?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() debugRetention?: boolean;
}

export class SetAiFlagDto {
  @ApiProperty() @IsBoolean() enabled!: boolean;
}

export class AiUsageQueryDto {
  @ApiPropertyOptional({ description: 'On or after (default: 30 days ago).' })
  @IsOptional()
  @IsISO8601()
  from?: string;
  @ApiPropertyOptional({ description: 'Before (default: now). At most 366 days from `from`.' })
  @IsOptional()
  @IsISO8601()
  to?: string;
}

export class AiCapabilityUsageDto {
  @ApiProperty() capability!: string;
  @ApiProperty() total!: number;
  @ApiProperty({ description: 'Answers delivered.' }) ok!: number;
  @ApiProperty({ description: 'Stopped by moderation or a refusal.' }) blocked!: number;
  @ApiProperty({ description: 'Provider errors and invalid output.' }) failed!: number;
  @ApiProperty({ description: 'Stopped by a rate limit, monthly cap or kill switch.' })
  limited!: number;
  @ApiProperty() inputTokens!: number;
  @ApiProperty() outputTokens!: number;
  @ApiProperty({ description: 'Average latency of answered calls, ms.' }) avgLatencyMs!: number;
}

export class AiDayCountDto {
  @ApiProperty({ description: 'Nairobi calendar day, YYYY-MM-DD.' }) date!: string;
  @ApiProperty() count!: number;
}

export class AiUsageDto {
  @ApiProperty() from!: string;
  @ApiProperty() to!: string;
  @ApiProperty() total!: number;
  @ApiProperty({ description: 'Distinct members who used AI in the range (a count, never names).' })
  uniqueMembers!: number;
  @ApiProperty({ description: 'Calls answered by the fake provider.' }) testModeCalls!: number;
  @ApiProperty({ type: [AiCapabilityUsageDto] }) byCapability!: AiCapabilityUsageDto[];
  @ApiProperty({ type: 'object', additionalProperties: { type: 'number' } })
  byOutcome!: Record<string, number>;
  @ApiProperty({ type: [AiDayCountDto] }) byDay!: AiDayCountDto[];
}
