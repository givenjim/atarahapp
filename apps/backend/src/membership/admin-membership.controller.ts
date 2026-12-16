import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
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
import { AdminMembershipService } from './admin-membership.service';
import {
  AdminMembershipDetailDto,
  AdminMembershipDto,
  AdminMembershipsQueryDto,
  AdminScholarshipDto,
  AdminScholarshipsQueryDto,
  DecideScholarshipDto,
  ExtendMembershipDto,
  GrantMembershipDto,
  MembershipPlanSettingDto,
  MembershipReportDto,
  ReasonDto,
  ScholarshipEvidenceUrlDto,
  SetPlanPriceDto,
} from './membership.dto';
import { MembershipService } from './membership.service';
import { ScholarshipService } from './scholarship.service';

/** Staff operations on Pro under /api/v1/admin. Every route needs `membership.manage`; every change is audited. */
@ApiTags('Admin memberships')
@ApiBearerAuth('access-token')
@RequiresPermission('admin.access', 'membership.manage')
@Controller('admin')
export class AdminMembershipController {
  constructor(
    private readonly admin: AdminMembershipService,
    private readonly membership: MembershipService,
    private readonly scholarships: ScholarshipService,
  ) {}

  private actor(auth: AuthContext, ip?: string, requestId?: string) {
    return { userId: auth.userId, ip, requestId };
  }

  // ---- memberships ----

  @ApiEnvelope(AdminMembershipDto, { isArray: true })
  @Get('memberships')
  async list(@Query() q: AdminMembershipsQueryDto) {
    const { items, meta } = await this.admin.list(q);
    return new Paged(items, meta);
  }

  @ApiEnvelope(MembershipReportDto)
  @Get('memberships/report')
  report() {
    return this.admin.report();
  }

  @ApiEnvelope(AdminMembershipDetailDto)
  @Get('memberships/:id')
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.admin.detail(id);
  }

  @RequiresRecentAuth()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AdminMembershipDto)
  @Post('memberships/grant')
  async grant(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: GrantMembershipDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    const m = await this.membership.grant(this.actor(auth, ip, requestId), dto);
    return this.admin.summary(m.id);
  }

  /** Ends Pro now (no refund; money goes through Payments). Needs a fresh authenticator code. */
  @RequiresRecentAuth()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AdminMembershipDto)
  @Post('memberships/:id/revoke')
  async revoke(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReasonDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    const m = await this.membership.revoke(this.actor(auth, ip, requestId), id, dto.reason);
    return this.admin.summary(m.id);
  }

  @RequiresRecentAuth()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AdminMembershipDto)
  @Post('memberships/:id/extend')
  async extend(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ExtendMembershipDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    const m = await this.membership.extend(
      this.actor(auth, ip, requestId),
      id,
      dto.days,
      dto.reason,
    );
    return this.admin.summary(m.id);
  }

  // ---- plan price ----

  @ApiEnvelope(MembershipPlanSettingDto)
  @Get('membership-plan')
  plan() {
    return this.admin.plan();
  }

  /** The Pro price for new payments. Needs a fresh authenticator code; audited with the reason. */
  @RequiresRecentAuth()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(MembershipPlanSettingDto)
  @Put('membership-plan/price')
  setPrice(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: SetPlanPriceDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.setPrice(this.actor(auth, ip, requestId), dto.priceMinor, dto.reason);
  }

  // ---- scholarships ----

  @ApiEnvelope(AdminScholarshipDto, { isArray: true })
  @Get('scholarships')
  async scholarshipList(@Query() q: AdminScholarshipsQueryDto) {
    const { items, meta } = await this.scholarships.list(q);
    return new Paged(items, meta);
  }

  @ApiEnvelope(AdminScholarshipDto)
  @Get('scholarships/:id')
  scholarship(@Param('id', ParseUUIDPipe) id: string) {
    return this.scholarships.get(id);
  }

  @ApiEnvelope(ScholarshipEvidenceUrlDto)
  @Get('scholarships/:id/evidence')
  evidence(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.scholarships.evidenceUrl(this.actor(auth, ip, requestId), id);
  }

  @RequiresRecentAuth()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AdminScholarshipDto)
  @Post('scholarships/:id/approve')
  approve(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecideScholarshipDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.scholarships.approve(this.actor(auth, ip, requestId), id, dto.note, dto.months);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AdminScholarshipDto)
  @Post('scholarships/:id/reject')
  reject(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecideScholarshipDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.scholarships.reject(this.actor(auth, ip, requestId), id, dto.note);
  }
}
