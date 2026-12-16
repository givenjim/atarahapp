// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'ai_limits_dto.g.dart';

@JsonSerializable()
class AiLimitsDto {
  const AiLimitsDto({
    required this.userPerMinute,
    required this.globalPerMinute,
    required this.monthlyCapFree,
    required this.monthlyCapPro,
    required this.debugRetention,
    required this.debugRetentionEffective,
  });
  
  factory AiLimitsDto.fromJson(Map<String, Object?> json) => _$AiLimitsDtoFromJson(json);
  
  final num userPerMinute;
  final num globalPerMinute;
  final num monthlyCapFree;
  final num monthlyCapPro;

  /// Debug copies kept 7 days. Honoured in dev only.
  final bool debugRetention;

  /// Debug retention is actually in effect (dev and switched on).
  final bool debugRetentionEffective;

  Map<String, Object?> toJson() => _$AiLimitsDtoToJson(this);
}
