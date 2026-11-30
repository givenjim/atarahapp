import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { type AuthContext } from '../access/access.types';
import { CurrentAuth } from '../access/decorators';
import { ApiEnvelope } from '../common/api-envelope';
import {
  ApplyScholarshipDto,
  MembershipViewDto,
  ScholarshipApplicationDto,
  ScholarshipEvidenceUploadDto,
  ScholarshipEvidenceUploadResultDto,
} from './membership.dto';
import { MembershipService } from './membership.service';
import { ScholarshipService } from './scholarship.service';

/**
 * Pro membership for the signed-in member. Reading the membership (`GET /me/membership`) lives in the account module's
 * controller so the P1-M11 route is unchanged; upgrading and renewing are payments with purpose MEMBERSHIP (`POST /payments`).
 */
@ApiTags('Membership')
@ApiBearerAuth('access-token')
@Controller('me')
export class MembershipController {
  constructor(
    private readonly membership: MembershipService,
    private readonly scholarships: ScholarshipService,
  ) {}

  /** Cancel anytime: Pro stays on until the paid period ends and does not renew. */
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiEnvelope(MembershipViewDto)
  @Post('membership/cancel')
  cancel(@CurrentAuth() auth: AuthContext) {
    return this.membership.cancel(auth.userId);
  }

  /** Undo a cancellation while the paid period is still running. */
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiEnvelope(MembershipViewDto)
  @Post('membership/resume')
  resume(@CurrentAuth() auth: AuthContext) {
    return this.membership.resume(auth.userId);
  }

  /** "Check scholarship eligibility": send an application. One open application per member. */
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiEnvelope(ScholarshipApplicationDto, { status: 201 })
  @Post('scholarship')
  apply(@CurrentAuth() auth: AuthContext, @Body() dto: ApplyScholarshipDto) {
    return this.scholarships.apply(auth.userId, dto);
  }

  @HttpCode(200)
  @ApiEnvelope(ScholarshipApplicationDto)
  @Post('scholarship/withdraw')
  withdraw(@CurrentAuth() auth: AuthContext) {
    return this.scholarships.withdraw(auth.userId);
  }

  /** Step 1 of attaching evidence: a signed upload address in the private evidence bucket. Finish with POST /media/{id}/complete. */
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiEnvelope(ScholarshipEvidenceUploadResultDto, { status: 201 })
  @Post('scholarship/evidence')
  evidence(@CurrentAuth() auth: AuthContext, @Body() dto: ScholarshipEvidenceUploadDto) {
    return this.scholarships.evidenceUpload(auth.userId, dto);
  }
}
