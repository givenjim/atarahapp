import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { type AuthContext } from '../access/access.types';
import { CurrentAuth, RequiresPermission } from '../access/decorators';
import { ApiEnvelope } from '../common/api-envelope';
import { CreativeCardDto } from '../discover/discover.dto';
import {
  CountyEcosystemDto,
  EconomyOverviewDto,
  OrganisationDetailDto,
  RisingTalentQueryDto,
} from './economy.dto';
import { EconomyService } from './economy.service';

/** The creative economy layer for signed-in members (P3-M3): overview, county ecosystems, organisations, rising talent. */
@ApiTags('Creative economy')
@ApiBearerAuth('access-token')
@RequiresPermission('profile.view')
@Controller('economy')
export class EconomyController {
  constructor(private readonly economy: EconomyService) {}

  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiEnvelope(EconomyOverviewDto)
  @Get()
  overview() {
    return this.economy.overview();
  }

  // Fixed paths first so `rising-talent` never reads as an id.
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiEnvelope(CreativeCardDto, { isArray: true })
  @Get('rising-talent')
  risingTalent(@Query() q: RisingTalentQueryDto) {
    return this.economy.risingTalent(q.county);
  }

  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @ApiEnvelope(CountyEcosystemDto)
  @Get('counties/:code')
  county(@CurrentAuth() auth: AuthContext, @Param('code') code: string) {
    return this.economy.county(auth.userId, code);
  }

  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @ApiEnvelope(OrganisationDetailDto)
  @Get('organisations/:id')
  organisation(@CurrentAuth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.economy.organisation(auth.userId, id);
  }
}
