import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { LegalDocumentType } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { type AuthContext } from '../access/access.types';
import {
  ClientIp,
  CurrentAuth,
  RequestIdParam,
  RequiresPermission,
  RequiresRecentAuth,
} from '../access/decorators';
import { ApiEnvelope } from '../common/api-envelope';
import { AbuseService } from './abuse.service';
import { AccessReviewService } from './access-review.service';
import { ConsentService } from './consent.service';

class ConsentItemDto {
  @ApiProperty({ enum: LegalDocumentType, enumName: 'LegalDocumentType' })
  documentType!: LegalDocumentType;
  @ApiPropertyOptional({ type: String, nullable: true }) acceptedVersion!: string | null;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  acceptedAt!: Date | null;
  @ApiPropertyOptional({ type: String, nullable: true }) currentVersion!: string | null;
  @ApiProperty() needsReaccept!: boolean;
}

class MarketingConsentDto {
  @ApiProperty() granted!: boolean;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true }) since!: Date | null;
}

class ConsentOverviewDto {
  @ApiProperty({ type: [ConsentItemDto] }) documents!: ConsentItemDto[];
  @ApiProperty({ type: MarketingConsentDto }) marketing!: MarketingConsentDto;
}

class AcceptConsentDto {
  @ApiProperty({ enum: LegalDocumentType, enumName: 'LegalDocumentType' })
  @IsEnum(LegalDocumentType)
  documentType!: LegalDocumentType;

  @ApiProperty({ maxLength: 40, description: 'The published version being accepted.' })
  @IsString()
  @MaxLength(40)
  version!: string;
}

class AccessReviewRoleDto {
  @ApiProperty() key!: string;
  @ApiProperty({ type: String, format: 'date-time' }) grantedAt!: Date;
  @ApiPropertyOptional({ type: String, nullable: true }) grantedBy!: string | null;
}

class AccessReviewRowDto {
  @ApiProperty({ format: 'uuid' }) userId!: string;
  @ApiProperty() fullName!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) email!: string | null;
  @ApiProperty() status!: string;
  @ApiProperty({ type: [AccessReviewRoleDto] }) roles!: AccessReviewRoleDto[];
  @ApiProperty() hasVerifiedTotp!: boolean;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  lastAdminActivityAt!: Date | null;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  lastLoginAt!: Date | null;
  @ApiProperty({
    type: [String],
    enum: ['NO_VERIFIED_TOTP', 'DORMANT', 'ACCOUNT_NOT_ACTIVE', 'NEVER_ACTIVE'],
  })
  flags!: string[];
}

class AccessReviewSummaryDto {
  @ApiProperty() staff!: number;
  @ApiProperty() flagged!: number;
  @ApiProperty() superAdmins!: number;
}

class AccessReviewDto {
  @ApiProperty({ type: String, format: 'date-time' }) generatedAt!: Date;
  @ApiProperty({ example: '2026-Q4' }) period!: string;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  lastCompletedAt!: Date | null;
  @ApiProperty({ description: 'No completed review in the last 90 days.' }) due!: boolean;
  @ApiProperty({ type: [AccessReviewRowDto] }) staff!: AccessReviewRowDto[];
  @ApiProperty({ type: AccessReviewSummaryDto }) summary!: AccessReviewSummaryDto;
}

class CompleteAccessReviewDto {
  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

class AbuseAlertDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'abuse.report_target_volume' }) action!: string;
  @ApiProperty() entityType!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) entityId!: string | null;
  @ApiPropertyOptional({ description: 'Counts and reasons only; never message text.' })
  detail!: unknown;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
}

class AbuseAlertsQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 200, default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}

/** Member-facing consent records (P3-M6). */
@ApiTags('Privacy')
@ApiBearerAuth('access-token')
@Controller('me/consents')
export class ConsentController {
  constructor(private readonly consents: ConsentService) {}

  @ApiEnvelope(ConsentOverviewDto)
  @Get()
  overview(@CurrentAuth() auth: AuthContext) {
    return this.consents.overview(auth.userId);
  }

  /** Accept the currently published version of a legal document (for example after it changes). */
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(ConsentOverviewDto)
  @Post()
  accept(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: AcceptConsentDto,
    @ClientIp() ip: string | undefined,
  ) {
    return this.consents.accept(auth.userId, dto.documentType, dto.version, ip);
  }
}

/** Security operations for staff: the quarterly access review and abuse alerts (P3-M6). */
@ApiTags('Admin security')
@ApiBearerAuth('access-token')
@Controller('admin/security')
export class AdminSecurityController {
  constructor(
    private readonly review: AccessReviewService,
    private readonly abuse: AbuseService,
  ) {}

  @RequiresPermission('admin.access', 'role.manage')
  @ApiEnvelope(AccessReviewDto)
  @Get('access-review')
  accessReview() {
    return this.review.report();
  }

  @RequiresPermission('admin.access', 'role.manage')
  @RequiresRecentAuth()
  @HttpCode(200)
  @ApiEnvelope(AccessReviewDto)
  @Post('access-review/complete')
  completeReview(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: CompleteAccessReviewDto,
    @ClientIp() ip: string | undefined,
    @RequestIdParam() requestId: string | undefined,
  ) {
    return this.review.complete(auth.userId, dto.note, { ip, requestId });
  }

  @RequiresPermission('admin.access', 'report.resolve')
  @ApiEnvelope(AbuseAlertDto, { isArray: true })
  @Get('abuse-alerts')
  abuseAlerts(@Query() q: AbuseAlertsQueryDto) {
    return this.abuse.listAlerts(q.limit ?? 50);
  }
}
