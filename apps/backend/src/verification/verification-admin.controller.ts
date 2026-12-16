import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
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
import { Paged } from '../common/response-envelope.interceptor';
import {
  AdminCaseDetailDto,
  AdminCaseQueryDto,
  AdminCaseRowDto,
  AdminSlaDto,
  AdminSummaryDto,
  ApproveCaseDto,
  EvidenceAccessDto,
  RejectCaseDto,
  RequestInfoDto,
  RevokeCaseDto,
} from './verification.dto';
import { VerificationReviewService } from './verification-review.service';

/**
 * The reviewer workspace under /api/v1/admin/verification. Viewing, claiming and opening evidence need
 * `verification.review`; approving, rejecting, asking for more and revoking need `verification.decide`.
 * Whether the caller may touch a given case (not their own, assigned to them) is decided in the service.
 */
@ApiTags('Admin verification')
@ApiBearerAuth('access-token')
@Controller('admin/verification')
export class VerificationAdminController {
  constructor(private readonly review: VerificationReviewService) {}

  private actor(auth: AuthContext, ip?: string, requestId?: string) {
    return { userId: auth.userId, ip, requestId };
  }

  @RequiresPermission('verification.review')
  @ApiEnvelope(AdminSummaryDto)
  @Get('summary')
  verificationSummary() {
    return this.review.summary();
  }

  @RequiresPermission('verification.review')
  @ApiEnvelope(AdminSlaDto)
  @Get('sla')
  verificationSla() {
    return this.review.slaReport();
  }

  @RequiresPermission('verification.review')
  @ApiEnvelope(AdminCaseRowDto, { isArray: true })
  @Get('cases')
  async verificationCases(@CurrentAuth() auth: AuthContext, @Query() q: AdminCaseQueryDto) {
    const { items, meta } = await this.review.list(this.actor(auth), q);
    return new Paged(items, meta);
  }

  @RequiresPermission('verification.review')
  @ApiEnvelope(AdminCaseDetailDto)
  @Get('cases/:id')
  verificationCaseDetail(@CurrentAuth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.review.detail(this.actor(auth), id);
  }

  @RequiresPermission('verification.review')
  @HttpCode(200)
  @ApiEnvelope(AdminCaseDetailDto)
  @Post('cases/:id/claim')
  claimVerificationCase(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.review.claim(this.actor(auth, ip, requestId), id);
  }

  @RequiresPermission('verification.review')
  @HttpCode(200)
  @ApiEnvelope(AdminCaseDetailDto)
  @Post('cases/:id/release')
  releaseVerificationCase(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.review.release(this.actor(auth, ip, requestId), id);
  }

  @RequiresRecentAuth()
  @RequiresPermission('verification.review')
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(EvidenceAccessDto)
  @Post('cases/:id/evidence/:evidenceId/access')
  verificationEvidenceAccess(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('evidenceId', ParseUUIDPipe) evidenceId: string,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.review.evidenceAccess(this.actor(auth, ip, requestId), id, evidenceId);
  }

  @RequiresRecentAuth()
  @RequiresPermission('verification.decide')
  @HttpCode(200)
  @ApiEnvelope(AdminCaseDetailDto)
  @Post('cases/:id/approve')
  approveVerificationCase(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApproveCaseDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.review.approve(this.actor(auth, ip, requestId), id, dto.notes, dto.expiresAt);
  }

  @RequiresRecentAuth()
  @RequiresPermission('verification.decide')
  @HttpCode(200)
  @ApiEnvelope(AdminCaseDetailDto)
  @Post('cases/:id/reject')
  rejectVerificationCase(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectCaseDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.review.reject(this.actor(auth, ip, requestId), id, dto.feedback, dto.notes);
  }

  @RequiresPermission('verification.decide')
  @HttpCode(200)
  @ApiEnvelope(AdminCaseDetailDto)
  @Post('cases/:id/request-info')
  requestVerificationInfo(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RequestInfoDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.review.requestInfo(this.actor(auth, ip, requestId), id, dto.message);
  }

  @RequiresRecentAuth()
  @RequiresPermission('verification.decide')
  @HttpCode(200)
  @ApiEnvelope(AdminCaseDetailDto)
  @Post('cases/:id/revoke')
  revokeVerification(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RevokeCaseDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.review.revoke(this.actor(auth, ip, requestId), id, dto.reason);
  }
}
