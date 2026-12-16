// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'ai_capability_usage_dto.g.dart';

@JsonSerializable()
class AiCapabilityUsageDto {
  const AiCapabilityUsageDto({
    required this.capability,
    required this.total,
    required this.ok,
    required this.blocked,
    required this.failed,
    required this.limited,
    required this.inputTokens,
    required this.outputTokens,
    required this.avgLatencyMs,
  });
  
  factory AiCapabilityUsageDto.fromJson(Map<String, Object?> json) => _$AiCapabilityUsageDtoFromJson(json);
  
  final String capability;
  final num total;

  /// Answers delivered.
  final num ok;

  /// Stopped by moderation or a refusal.
  final num blocked;

  /// Provider errors and invalid output.
  final num failed;

  /// Stopped by a rate limit, monthly cap or kill switch.
  final num limited;
  final num inputTokens;
  final num outputTokens;

  /// Average latency of answered calls, ms.
  final num avgLatencyMs;

  Map<String, Object?> toJson() => _$AiCapabilityUsageDtoToJson(this);
}
