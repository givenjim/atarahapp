import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export const AI_TONES = ['professional', 'warm', 'short'] as const;

/** Shared by every suggestion: how to label it and what has (not) happened to the member's data. */
export class AiSuggestionMetaDto {
  @ApiProperty({ description: 'Always true: label the text "AI-assisted".' }) aiAssisted!: boolean;
  @ApiProperty({ description: 'Always false: nothing is written until the member applies it.' })
  applied!: boolean;
  @ApiProperty({
    description: 'True when the fake provider answered: label "AI preview (test mode)".',
  })
  testMode!: boolean;
  @ApiProperty({ format: 'uuid' }) interactionId!: string;
  @ApiProperty() templateVersion!: string;
}

export class AiToneDto {
  @ApiPropertyOptional({ enum: AI_TONES, description: 'Default depends on the feature.' })
  @IsOptional()
  @IsIn(AI_TONES)
  tone?: (typeof AI_TONES)[number];
}

// ---- bio ----

export class BioSuggestionDto extends AiSuggestionMetaDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The bio as it is now (null if empty).',
  })
  current!: string | null;
  @ApiProperty() suggestion!: string;
  @ApiProperty({ description: 'professional | warm | short' }) tone!: string;
  @ApiProperty({ description: 'Longest bio the profile accepts.' }) maxLength!: number;
}

export class ApplyBioDto {
  @ApiProperty({
    minLength: 1,
    maxLength: 160,
    description: 'The suggestion, as the member left it.',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  text!: string;
}

export class AppliedBioDto {
  @ApiProperty() bio!: string;
  @ApiProperty() aiAssisted!: boolean;
}

// ---- project ----

export class ProjectSuggestionDto extends AiSuggestionMetaDto {
  @ApiProperty({ format: 'uuid' }) projectId!: string;
  @ApiProperty({ type: String, nullable: true }) current!: string | null;
  @ApiProperty() suggestion!: string;
  @ApiProperty({ description: 'professional | warm | short' }) tone!: string;
}

export class ApplyProjectDescriptionDto {
  @ApiProperty({ maxLength: 2000 })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  text!: string;
}

export class AppliedProjectDescriptionDto {
  @ApiProperty({ format: 'uuid' }) projectId!: string;
  @ApiProperty() description!: string;
  @ApiProperty() aiAssisted!: boolean;
}

// ---- opportunity ----

export class OppGapItemDto {
  @ApiProperty({ format: 'uuid' }) ruleId!: string;
  @ApiProperty() label!: string;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Plain reason ("You have 1 of 3 projects").',
  })
  detail!: string | null;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Label of the link that fixes it.',
  })
  fixLabel!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true, description: 'App route that fixes it.' })
  fixPath!: string | null;
}

export class OppPointDto {
  @ApiProperty({ description: 'qualify | prepare | timing' }) kind!: string;
  @ApiProperty({ description: 'good | warn | info' }) tone!: string;
  @ApiProperty() title!: string;
  @ApiProperty() text!: string;
}

export class OppExplanationDto extends AiSuggestionMetaDto {
  @ApiProperty({ format: 'uuid' }) opportunityId!: string;
  @ApiProperty({ description: 'AI summary in plain words.' }) summary!: string;
  @ApiProperty({ type: [String] }) keyPoints!: string[];
  @ApiProperty({ type: [String], description: 'Preparation ideas from the AI (not eligibility).' })
  prepare!: string[];
  @ApiProperty() timing!: string;
  @ApiProperty({
    type: [OppPointDto],
    description:
      '"You likely qualify / Prepare / Timing", computed from the real profile-gap result.',
  })
  points!: OppPointDto[];
  @ApiProperty({ description: 'READY | MISSING | UNCHECKED | NO_RULES' }) verdict!: string;
  @ApiProperty({
    type: [String],
    description: 'Requirements the member meets (from the real check).',
  })
  met!: string[];
  @ApiProperty({
    type: [OppGapItemDto],
    description: 'Requirements not met (from the real check).',
  })
  missing!: OppGapItemDto[];
}

export class PrepareDto {
  @ApiPropertyOptional({
    type: [String],
    description: 'Preparation ideas shown in the summary that the member wants on the checklist.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @MaxLength(240, { each: true })
  prepare?: string[];
}

export class ChecklistItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() label!: string;
  @ApiProperty() done!: boolean;
  @ApiProperty({ description: 'missing | ai' }) source!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) fixLabel!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) fixPath!: string | null;
}

export class PrepareResultDto {
  @ApiProperty({ format: 'uuid' }) opportunityId!: string;
  @ApiProperty({ type: [ChecklistItemDto] }) checklist!: ChecklistItemDto[];
}

// ---- learn ----

export class LearnRecommendationDto {
  @ApiProperty({ format: 'uuid' }) contentId!: string;
  @ApiProperty() title!: string;
  @ApiProperty() type!: string;
  @ApiProperty() level!: string;
  @ApiProperty() summary!: string;
  @ApiProperty({ description: 'Why this fits the member (AI-assisted).' }) reason!: string;
}

export class LearnNextDto extends AiSuggestionMetaDto {
  @ApiProperty({ type: [LearnRecommendationDto] }) recommendations!: LearnRecommendationDto[];
}
