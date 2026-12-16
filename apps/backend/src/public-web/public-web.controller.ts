import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { OpportunityType } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Public } from '../access/decorators';
import { PageQueryDto } from '../common/pagination';
import { Paged } from '../common/response-envelope.interceptor';
import { PublicWebService } from './public-web.service';

export class PublicOpportunitiesQueryDto extends PageQueryDto {
  @IsOptional()
  @IsEnum(OpportunityType)
  type?: OpportunityType;
}

export class PublicLimitDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  limit: number = 12;
}

/**
 * Read-only endpoints for the public web (P3-M4). Public, rate-limited, PUBLIC-visibility data only. Excluded from
 * the OpenAPI document: the web has its own typed reader (apps/web/src/lib/api.ts).
 */
@ApiExcludeController()
@Public()
@Throttle({ default: { limit: 120, ttl: 60_000 } })
@Controller('public-web')
export class PublicWebController {
  constructor(private readonly web: PublicWebService) {}

  @Get('creatives')
  creatives(@Query() q: PublicLimitDto) {
    return this.web.creatives(q.limit);
  }

  @Get('opportunities')
  async opportunities(@Query() q: PublicOpportunitiesQueryDto) {
    const { items, meta } = await this.web.opportunities(q);
    return new Paged(items, meta);
  }

  @Get('opportunities/:slug')
  opportunity(@Param('slug') slug: string) {
    return this.web.opportunity(slug.slice(0, 160));
  }

  @Get('sitemap')
  sitemap() {
    return this.web.sitemap();
  }

  @Get('pro')
  pro() {
    return this.web.pro();
  }

  @Get('article-categories')
  articleCategories() {
    return this.web.articleCategories();
  }

  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @Get('cv/:handle/:token')
  sharedCv(@Param('handle') handle: string, @Param('token') token: string) {
    return this.web.sharedCv(handle, token);
  }
}
