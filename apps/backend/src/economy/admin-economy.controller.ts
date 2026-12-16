import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { type AuthContext } from '../access/access.types';
import { ClientIp, CurrentAuth, RequestIdParam, RequiresPermission } from '../access/decorators';
import { ApiEnvelope } from '../common/api-envelope';
import { Paged } from '../common/response-envelope.interceptor';
import { AdminEconomyService } from './admin-economy.service';
import {
  AdminOrganisationDto,
  AdminOrganisationsQueryDto,
  AdminRisingTalentDto,
  AdminRisingTalentQueryDto,
  CreateRisingTalentDto,
  DataQualityReportDto,
  EndRisingTalentDto,
  ImportCsvDto,
  OrganisationFieldsDto,
  OrgImportReportDto,
  OrgImportResultDto,
  RefreshQueuedDto,
  StatsStatusDto,
  UpdateOrganisationDto,
} from './economy.dto';

const PERMS = ['admin.access', 'creative-economy.manage'] as const;

/** Staff operations for the creative economy layer under /api/v1/admin/economy. */
@ApiTags('Admin creative economy')
@ApiBearerAuth('access-token')
@Controller('admin/economy')
export class AdminEconomyController {
  constructor(private readonly admin: AdminEconomyService) {}

  // ---- organisations (CSV paths before `:id`) ----

  @RequiresPermission(...PERMS)
  @HttpCode(200)
  @ApiEnvelope(OrgImportReportDto)
  @Post('organisations/import/preview')
  previewImport(@Body() dto: ImportCsvDto) {
    return this.admin.previewImport(dto.csv);
  }

  @RequiresPermission(...PERMS)
  @HttpCode(200)
  @ApiEnvelope(OrgImportResultDto)
  @Post('organisations/import')
  commitImport(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: ImportCsvDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.commitImport({ userId: auth.userId, ip, requestId }, dto.csv);
  }

  @RequiresPermission(...PERMS)
  @ApiEnvelope(AdminOrganisationDto, { isArray: true })
  @Get('organisations')
  async list(@Query() q: AdminOrganisationsQueryDto) {
    const { items, meta } = await this.admin.listOrganisations(q);
    return new Paged(items, meta);
  }

  @RequiresPermission(...PERMS)
  @ApiEnvelope(AdminOrganisationDto, { status: 201 })
  @Post('organisations')
  create(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: OrganisationFieldsDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.createOrganisation({ userId: auth.userId, ip, requestId }, dto);
  }

  @RequiresPermission(...PERMS)
  @ApiEnvelope(AdminOrganisationDto)
  @Get('organisations/:id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.admin.getOrganisation(id);
  }

  @RequiresPermission(...PERMS)
  @ApiEnvelope(AdminOrganisationDto)
  @Patch('organisations/:id')
  update(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrganisationDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.updateOrganisation({ userId: auth.userId, ip, requestId }, id, dto);
  }

  @RequiresPermission(...PERMS)
  @HttpCode(200)
  @ApiEnvelope(AdminOrganisationDto)
  @Post('organisations/:id/publish')
  publish(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.publish({ userId: auth.userId, ip, requestId }, id);
  }

  @RequiresPermission(...PERMS)
  @HttpCode(200)
  @ApiEnvelope(AdminOrganisationDto)
  @Post('organisations/:id/archive')
  archive(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.archive({ userId: auth.userId, ip, requestId }, id);
  }

  // ---- rising talent ----

  @RequiresPermission(...PERMS)
  @ApiEnvelope(AdminRisingTalentDto, { isArray: true })
  @Get('rising-talent')
  async listPicks(@Query() q: AdminRisingTalentQueryDto) {
    const { items, meta } = await this.admin.listRisingTalent(q);
    return new Paged(items, meta);
  }

  @RequiresPermission(...PERMS)
  @ApiEnvelope(AdminRisingTalentDto, { status: 201 })
  @Post('rising-talent')
  addPick(
    @CurrentAuth() auth: AuthContext,
    @Body() dto: CreateRisingTalentDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.addRisingTalent({ userId: auth.userId, ip, requestId }, dto);
  }

  @RequiresPermission(...PERMS)
  @HttpCode(200)
  @Delete('rising-talent/:id')
  endPick(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EndRisingTalentDto,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.endRisingTalent({ userId: auth.userId, ip, requestId }, id, dto);
  }

  // ---- stats and data quality ----

  @RequiresPermission(...PERMS)
  @ApiEnvelope(StatsStatusDto)
  @Get('stats')
  stats() {
    return this.admin.statsStatus();
  }

  @RequiresPermission(...PERMS)
  @HttpCode(202)
  @ApiEnvelope(RefreshQueuedDto, { status: 202 })
  @Post('stats/refresh')
  refresh(
    @CurrentAuth() auth: AuthContext,
    @ClientIp() ip?: string,
    @RequestIdParam() requestId?: string,
  ) {
    return this.admin.triggerRefresh({ userId: auth.userId, ip, requestId });
  }

  @RequiresPermission(...PERMS)
  @ApiEnvelope(DataQualityReportDto)
  @Get('data-quality')
  dataQuality() {
    return this.admin.dataQuality();
  }
}
