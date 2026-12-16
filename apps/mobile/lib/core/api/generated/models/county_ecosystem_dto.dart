// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'count_view_dto.dart';
import 'county_ref_dto.dart';
import 'creative_card_dto.dart';
import 'discipline_bar_dto.dart';
import 'organisation_card_dto.dart';

part 'county_ecosystem_dto.g.dart';

@JsonSerializable()
class CountyEcosystemDto {
  const CountyEcosystemDto({
    required this.county,
    required this.creatives,
    required this.organisationsCount,
    required this.openOpportunities,
    required this.disciplines,
    required this.organisations,
    required this.risingTalent,
    this.computedAt,
  });
  
  factory CountyEcosystemDto.fromJson(Map<String, Object?> json) => _$CountyEcosystemDtoFromJson(json);
  
  final CountyRefDto county;
  final CountViewDto creatives;
  final num organisationsCount;
  final num openOpportunities;
  final DateTime? computedAt;
  final List<DisciplineBarDto> disciplines;
  final List<OrganisationCardDto> organisations;

  /// Curated picks living in this county who show their county.
  final List<CreativeCardDto> risingTalent;

  Map<String, Object?> toJson() => _$CountyEcosystemDtoToJson(this);
}
