// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'count_view_dto.dart';
import 'country_lite_dto.dart';
import 'county_summary_dto.dart';

part 'economy_overview_dto.g.dart';

@JsonSerializable()
class EconomyOverviewDto {
  const EconomyOverviewDto({
    required this.country,
    required this.countiesCount,
    required this.creatives,
    required this.openOpportunities,
    required this.organisations,
    required this.counties,
    this.computedAt,
  });
  
  factory EconomyOverviewDto.fromJson(Map<String, Object?> json) => _$EconomyOverviewDtoFromJson(json);
  
  final CountryLiteDto country;
  final num countiesCount;
  final CountViewDto creatives;
  final num openOpportunities;
  final num organisations;

  /// When the aggregates were last rebuilt; null before the first run.
  final DateTime? computedAt;
  final List<CountySummaryDto> counties;

  Map<String, Object?> toJson() => _$EconomyOverviewDtoToJson(this);
}
