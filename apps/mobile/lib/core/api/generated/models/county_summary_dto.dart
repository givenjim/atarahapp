// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'count_view_dto.dart';

part 'county_summary_dto.g.dart';

@JsonSerializable()
class CountySummaryDto {
  const CountySummaryDto({
    required this.id,
    required this.code,
    required this.name,
    required this.number,
    required this.creatives,
    required this.organisations,
    required this.openOpportunities,
  });
  
  factory CountySummaryDto.fromJson(Map<String, Object?> json) => _$CountySummaryDtoFromJson(json);
  
  final String id;

  /// Atarah three-letter code, e.g. NBI.
  final String code;
  final String name;

  /// County number 1 to 47.
  final num number;
  final CountViewDto creatives;
  final num organisations;
  final num openOpportunities;

  Map<String, Object?> toJson() => _$CountySummaryDtoToJson(this);
}
