// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_capability_usage_dto.dart';
import 'ai_day_count_dto.dart';

part 'ai_usage_dto.g.dart';

@JsonSerializable()
class AiUsageDto {
  const AiUsageDto({
    required this.from,
    required this.to,
    required this.total,
    required this.uniqueMembers,
    required this.testModeCalls,
    required this.byCapability,
    required this.byOutcome,
    required this.byDay,
  });
  
  factory AiUsageDto.fromJson(Map<String, Object?> json) => _$AiUsageDtoFromJson(json);
  
  final String from;
  final String to;
  final num total;

  /// Distinct members who used AI in the range (a count, never names).
  final num uniqueMembers;

  /// Calls answered by the fake provider.
  final num testModeCalls;
  final List<AiCapabilityUsageDto> byCapability;
  final Map<String, num> byOutcome;
  final List<AiDayCountDto> byDay;

  Map<String, Object?> toJson() => _$AiUsageDtoToJson(this);
}
