// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_quota_dto_plan.dart';

part 'ai_quota_dto.g.dart';

@JsonSerializable()
class AiQuotaDto {
  const AiQuotaDto({
    required this.plan,
    required this.used,
    required this.cap,
  });
  
  factory AiQuotaDto.fromJson(Map<String, Object?> json) => _$AiQuotaDtoFromJson(json);
  
  final AiQuotaDtoPlan plan;

  /// AI requests used this calendar month (UTC).
  final num used;

  /// Monthly cap for the plan.
  final num cap;

  Map<String, Object?> toJson() => _$AiQuotaDtoToJson(this);
}
