import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { OrganisationStatus, OrganisationType } from '@prisma/client';
import { PageQueryDto } from '../common/pagination';
import { CreativeCardDto } from '../discover/discover.dto';
import { ImportCsvDto } from '../opportunities/opportunities.dto';

export { ImportCsvDto };

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

// ---- member: reading ----------------------------------------------------------------------------------------------

export class CountViewDto {
  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: 'The number; null when it is 1 to 4 and must not be shown.',
  })
  count!: number | null;
  @ApiProperty({ description: 'What to print: "128", "0" or "Fewer than 5".' }) label!: string;
  @ApiProperty() suppressed!: boolean;
}

export class CountySummaryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ description: 'Atarah three-letter code, e.g. NBI.' }) code!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ description: 'County number 1 to 47.' }) number!: number;
  @ApiProperty({ type: CountViewDto }) creatives!: CountViewDto;
  @ApiProperty() organisations!: number;
  @ApiProperty() openOpportunities!: number;
}

export class CountryLiteDto {
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
}

export class EconomyOverviewDto {
  @ApiProperty({ type: CountryLiteDto }) country!: CountryLiteDto;
  @ApiProperty() countiesCount!: number;
  @ApiProperty({ type: CountViewDto }) creatives!: CountViewDto;
  @ApiProperty() openOpportunities!: number;
  @ApiProperty() organisations!: number;
  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'When the aggregates were last rebuilt; null before the first run.',
  })
  computedAt!: string | null;
  @ApiProperty({ type: [CountySummaryDto] }) counties!: CountySummaryDto[];
}

export class DisciplineBarDto {
  @ApiProperty({ format: 'uuid' }) disciplineId!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: CountViewDto }) count!: CountViewDto;
  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description:
      'Bar width 0 to 1 relative to the largest visible discipline; null when suppressed.',
  })
  share!: number | null;
}

export class OrganisationCardDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: OrganisationType, enumName: 'OrganisationType' }) type!: OrganisationType;
  @ApiProperty() typeLabel!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) town!: string | null;
  @ApiProperty() verified!: boolean;
}

export class CountyRefDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiProperty() number!: number;
}

export class CountyEcosystemDto {
  @ApiProperty({ type: CountyRefDto }) county!: CountyRefDto;
  @ApiProperty({ type: CountViewDto }) creatives!: CountViewDto;
  @ApiProperty() organisationsCount!: number;
  @ApiProperty() openOpportunities!: number;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  computedAt!: string | null;
  @ApiProperty({ type: [DisciplineBarDto] }) disciplines!: DisciplineBarDto[];
  @ApiProperty({ type: [OrganisationCardDto] }) organisations!: OrganisationCardDto[];
  @ApiProperty({
    type: [CreativeCardDto],
    description: 'Curated picks living in this county who show their county.',
  })
  risingTalent!: CreativeCardDto[];
}

export class OrganisationDetailDto extends OrganisationCardDto {
  @ApiPropertyOptional({ type: CountyRefDto, nullable: true }) county!: CountyRefDto | null;
  @ApiPropertyOptional({ type: String, nullable: true }) description!: string | null;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'https address. Open it only through the "Leaving Atarah" confirmation.',
  })
  website!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) websiteDomain!: string | null;
}

export class RisingTalentQueryDto {
  @ApiPropertyOptional({ description: 'Three-letter county code to scope the list.' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @Matches(/^[A-Z]{3}$/)
  county?: string;
}

// ---- staff --------------------------------------------------------------------------------------------------------

export class AdminOrganisationsQueryDto extends PageQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) q?: string;
  @ApiPropertyOptional({ enum: OrganisationStatus, enumName: 'OrganisationStatus' })
  @IsOptional()
  @IsEnum(OrganisationStatus)
  status?: OrganisationStatus;
  @ApiPropertyOptional({ enum: OrganisationType, enumName: 'OrganisationType' })
  @IsOptional()
  @IsEnum(OrganisationType)
  type?: OrganisationType;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() countyId?: string;
}

export class OrganisationFieldsDto {
  @ApiProperty({ minLength: 2, maxLength: 140 })
  @Transform(trim)
  @IsString()
  @Length(2, 140)
  name!: string;

  @ApiProperty({ enum: OrganisationType, enumName: 'OrganisationType' })
  @IsEnum(OrganisationType)
  type!: OrganisationType;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  countyId?: string | null;

  @ApiPropertyOptional({ nullable: true, maxLength: 80 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(80)
  town?: string | null;

  @ApiPropertyOptional({ nullable: true, maxLength: 600 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(600)
  description?: string | null;

  @ApiPropertyOptional({ nullable: true, description: 'https address.' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  website?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn([true, false])
  verified?: boolean;
}

export class UpdateOrganisationDto {
  @ApiPropertyOptional() @IsOptional() @Transform(trim) @IsString() @Length(2, 140) name?: string;
  @ApiPropertyOptional({ enum: OrganisationType, enumName: 'OrganisationType' })
  @IsOptional()
  @IsEnum(OrganisationType)
  type?: OrganisationType;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) @IsOptional() @IsUUID() countyId?:
    string | null;
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(80)
  town?: string | null;
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(600)
  description?: string | null;
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  website?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsIn([true, false]) verified?: boolean;
}

export class AdminOrganisationDto extends OrganisationDetailDto {
  @ApiProperty({ enum: OrganisationStatus, enumName: 'OrganisationStatus' })
  status!: OrganisationStatus;
  @ApiProperty() slug!: string;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true }) publishedAt!:
    string | null;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true }) importedAt!:
    string | null;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

export class OrgImportPreviewRowDto {
  @ApiProperty() line!: number;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: OrganisationType, enumName: 'OrganisationType' }) type!: OrganisationType;
  @ApiPropertyOptional({ type: String, nullable: true }) county!: string | null;
  @ApiProperty() alreadyExists!: boolean;
}

export class OrgImportIssueDto {
  @ApiProperty() line!: number;
  @ApiPropertyOptional({ type: String, nullable: true }) column!: string | null;
  @ApiProperty() message!: string;
}

export class OrgImportReportDto {
  @ApiProperty() totalCount!: number;
  @ApiProperty() validCount!: number;
  @ApiProperty({ type: [OrgImportIssueDto] }) issues!: OrgImportIssueDto[];
  @ApiProperty({ type: [OrgImportPreviewRowDto] }) preview!: OrgImportPreviewRowDto[];
}

export class OrgImportResultDto {
  @ApiProperty() created!: number;
  @ApiProperty() skipped!: number;
  @ApiProperty({ type: [OrgImportIssueDto] }) issues!: OrgImportIssueDto[];
}

export class CreateRisingTalentDto {
  @ApiProperty({ description: 'Handle of the member to feature (with or without @).' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/^@/, '').toLowerCase() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  handle!: string;

  @ApiProperty({
    minLength: 10,
    maxLength: 280,
    description:
      'Why this member is featured, in words. Required; popularity alone is not a reason.',
  })
  @Transform(trim)
  @IsString()
  @Length(10, 280)
  reason!: string;
}

export class EndRisingTalentDto {
  @ApiProperty({ minLength: 3, maxLength: 280 })
  @Transform(trim)
  @IsString()
  @Length(3, 280)
  reason!: string;
}

export class AdminRisingTalentDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() handle!: string;
  @ApiProperty() displayName!: string;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'County as staff see it, whatever its visibility.',
  })
  county!: string | null;
  @ApiProperty() locationHidden!: boolean;
  @ApiProperty() reason!: string;
  @ApiProperty() active!: boolean;
  @ApiProperty({
    description:
      'False when the member can no longer be shown (account inactive, onboarding undone).',
  })
  eligible!: boolean;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true }) endedAt!:
    string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) endedReason!: string | null;
}

export class AdminRisingTalentQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    description: 'true (default) lists active picks; false lists ended ones.',
  })
  @IsOptional()
  @Transform(({ value }) => !(value === 'false' || value === false))
  active?: boolean;
}

export class StatsStatusDto {
  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true }) lastComputedAt!:
    string | null;
  @ApiProperty() countiesWithStats!: number;
  @ApiProperty() countiesTotal!: number;
  @ApiProperty() creatives!: number;
}

export class RefreshQueuedDto {
  @ApiProperty() queued!: boolean;
}

export class DataQualityItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() label!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) detail!: string | null;
}

export class DataQualityCheckDto {
  @ApiProperty() key!: string;
  @ApiProperty() title!: string;
  @ApiProperty() count!: number;
  @ApiProperty({ type: [DataQualityItemDto], description: 'Up to 25 examples.' })
  items!: DataQualityItemDto[];
}

export class DataQualityReportDto {
  @ApiProperty({ type: String, format: 'date-time' }) generatedAt!: string;
  @ApiProperty({ type: [DataQualityCheckDto] }) checks!: DataQualityCheckDto[];
}
