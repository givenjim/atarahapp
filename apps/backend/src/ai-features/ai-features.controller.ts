import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { type AuthContext } from '../access/access.types';
import { CurrentAuth } from '../access/decorators';
import { ApiEnvelope } from '../common/api-envelope';
import {
  AiToneDto,
  AppliedBioDto,
  AppliedProjectDescriptionDto,
  ApplyBioDto,
  ApplyProjectDescriptionDto,
  BioSuggestionDto,
  LearnNextDto,
  OppExplanationDto,
  PrepareDto,
  PrepareResultDto,
  ProjectSuggestionDto,
} from './ai-features.dto';
import { AiFeaturesService } from './ai-features.service';

/**
 * Contextual AI (P3-M2). The `suggest`/`explain` calls only draft text. Nothing changes on the member's account until
 * they call an `apply` endpoint. Each call is also limited by the intelligence layer (per minute and per month).
 */
@ApiTags('AI features')
@ApiBearerAuth('access-token')
@Controller('ai')
export class AiFeaturesController {
  constructor(private readonly features: AiFeaturesService) {}

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(BioSuggestionDto)
  @Post('bio/improve')
  improveBio(@CurrentAuth() auth: AuthContext, @Body() dto: AiToneDto) {
    return this.features.suggestBio(auth.userId, 'ai_bio', dto.tone);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(BioSuggestionDto)
  @Post('bio/draft')
  draftBio(@CurrentAuth() auth: AuthContext, @Body() dto: AiToneDto) {
    return this.features.suggestBio(auth.userId, 'ai_onboarding_bio', dto.tone);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AppliedBioDto)
  @Post('bio/apply')
  applyBio(@CurrentAuth() auth: AuthContext, @Body() dto: ApplyBioDto) {
    return this.features.applyBio(auth.userId, dto.text);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(ProjectSuggestionDto)
  @Post('projects/:id/describe')
  describeProject(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AiToneDto,
  ) {
    return this.features.suggestProjectDescription(auth.userId, id, dto.tone);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(AppliedProjectDescriptionDto)
  @Post('projects/:id/apply')
  applyProject(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApplyProjectDescriptionDto,
  ) {
    return this.features.applyProjectDescription(auth.userId, id, dto.text);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(OppExplanationDto)
  @Post('opportunities/:id/explain')
  explain(@CurrentAuth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.features.explainOpportunity(auth.userId, id);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(PrepareResultDto)
  @Post('opportunities/:id/prepare')
  prepare(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PrepareDto,
  ) {
    return this.features.prepare(auth.userId, id, dto.prepare);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @HttpCode(200)
  @ApiEnvelope(LearnNextDto)
  @Post('learn/next')
  learnNext(@CurrentAuth() auth: AuthContext) {
    return this.features.learnNext(auth.userId);
  }
}
