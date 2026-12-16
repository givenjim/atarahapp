// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_capability_status_dto.dart';
import 'ai_quota_dto.dart';

part 'ai_status_dto.g.dart';

@JsonSerializable()
class AiStatusDto {
  const AiStatusDto({
    required this.capabilities,
    required this.quota,
  });
  
  factory AiStatusDto.fromJson(Map<String, Object?> json) => _$AiStatusDtoFromJson(json);
  
  final List<AiCapabilityStatusDto> capabilities;
  final AiQuotaDto quota;

  Map<String, Object?> toJson() => _$AiStatusDtoToJson(this);
}
