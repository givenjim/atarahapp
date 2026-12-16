import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { type AuthContext } from '../access/access.types';
import { CurrentAuth, RequiresEntitlement, RequiresPermission } from '../access/decorators';
import { ApiEnvelope } from '../common/api-envelope';
import { UploadTicketDto } from '../media/media.dto';
import {
  AddEvidenceDto,
  AddReferenceDto,
  CaseViewDto,
  UploadEvidenceFileDto,
  VerificationOverviewDto,
} from './verification.dto';
import { VerificationService } from './verification.service';

const perHour = (limit: number) => Throttle({ default: { limit, ttl: 3_600_000 } });

/**
 * The member's own verification (Verified Creative and skills). Reading is open to every member so a Free member sees
 * what Pro offers; starting, adding evidence and submitting need the Pro entitlement for the case type.
 */
@ApiTags('Verification')
@ApiBearerAuth('access-token')
@RequiresPermission('verification.request')
@Controller('verification')
export class VerificationController {
  constructor(private readonly verification: VerificationService) {}

  @ApiEnvelope(VerificationOverviewDto)
  @Get()
  verificationOverview(@CurrentAuth() auth: AuthContext) {
    return this.verification.overview(auth.userId);
  }

  @ApiEnvelope(CaseViewDto)
  @Get('creative')
  verificationCreative(@CurrentAuth() auth: AuthContext) {
    return this.verification.creativeCase(auth.userId);
  }

  @RequiresEntitlement('CREATIVE_VERIFICATION')
  @HttpCode(200)
  @ApiEnvelope(CaseViewDto)
  @perHour(20)
  @Post('creative/start')
  startCreativeVerification(@CurrentAuth() auth: AuthContext) {
    return this.verification.startCreative(auth.userId);
  }

  @ApiEnvelope(CaseViewDto)
  @Get('skills/:skillId')
  verificationSkill(
    @CurrentAuth() auth: AuthContext,
    @Param('skillId', ParseUUIDPipe) skillId: string,
  ) {
    return this.verification.skillCase(auth.userId, skillId);
  }

  @RequiresEntitlement('SKILL_VERIFICATION')
  @HttpCode(200)
  @ApiEnvelope(CaseViewDto)
  @perHour(40)
  @Post('skills/:skillId/start')
  startSkillVerification(
    @CurrentAuth() auth: AuthContext,
    @Param('skillId', ParseUUIDPipe) skillId: string,
  ) {
    return this.verification.startSkill(auth.userId, skillId);
  }

  @ApiEnvelope(CaseViewDto)
  @Get('cases/:id')
  verificationCase(@CurrentAuth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.verification.getCase(auth.userId, id);
  }

  /** Step 1 of an evidence file: a signed address for the private evidence bucket. Then PUT, then `POST /media/{id}/complete`. */
  @perHour(40)
  @HttpCode(201)
  @ApiEnvelope(UploadTicketDto, { status: 201 })
  @Post('cases/:id/uploads')
  requestEvidenceUpload(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UploadEvidenceFileDto,
  ) {
    return this.verification.requestEvidenceUpload(auth.userId, id, dto);
  }

  @perHour(60)
  @HttpCode(201)
  @ApiEnvelope(CaseViewDto, { status: 201 })
  @Post('cases/:id/evidence')
  addVerificationEvidence(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddEvidenceDto,
  ) {
    return this.verification.addEvidence(auth.userId, id, dto);
  }

  @ApiEnvelope(CaseViewDto)
  @Delete('cases/:id/evidence/:evidenceId')
  removeVerificationEvidence(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('evidenceId', ParseUUIDPipe) evidenceId: string,
  ) {
    return this.verification.removeEvidence(auth.userId, id, evidenceId);
  }

  @perHour(20)
  @HttpCode(201)
  @ApiEnvelope(CaseViewDto, { status: 201 })
  @Post('cases/:id/references')
  addVerificationReference(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddReferenceDto,
  ) {
    return this.verification.addReference(auth.userId, id, dto);
  }

  @perHour(10)
  @HttpCode(200)
  @ApiEnvelope(CaseViewDto)
  @Post('cases/:id/references/:referenceId/resend')
  resendVerificationReference(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('referenceId', ParseUUIDPipe) referenceId: string,
  ) {
    return this.verification.resendReference(auth.userId, id, referenceId);
  }

  @perHour(20)
  @HttpCode(200)
  @ApiEnvelope(CaseViewDto)
  @Post('cases/:id/submit')
  submitVerification(@CurrentAuth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.verification.submit(auth.userId, id);
  }
}
