// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'stats_status_dto.g.dart';

@JsonSerializable()
class StatsStatusDto {
  const StatsStatusDto({
    required this.countiesWithStats,
    required this.countiesTotal,
    required this.creatives,
    this.lastComputedAt,
  });
  
  factory StatsStatusDto.fromJson(Map<String, Object?> json) => _$StatsStatusDtoFromJson(json);
  
  final DateTime? lastComputedAt;
  final num countiesWithStats;
  final num countiesTotal;
  final num creatives;

  Map<String, Object?> toJson() => _$StatsStatusDtoToJson(this);
}
