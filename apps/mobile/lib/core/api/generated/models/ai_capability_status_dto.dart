// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_capability_status_dto_id.dart';

part 'ai_capability_status_dto.g.dart';

@JsonSerializable()
class AiCapabilityStatusDto {
  const AiCapabilityStatusDto({
    required this.id,
    required this.label,
    required this.available,
    required this.testMode,
  });
  
  factory AiCapabilityStatusDto.fromJson(Map<String, Object?> json) => _$AiCapabilityStatusDtoFromJson(json);
  
  final AiCapabilityStatusDtoId id;
  final String label;

  /// Flags on and a provider configured: the entry point may be shown.
  final bool available;

  /// True when the fake provider answers: label output "AI preview (test mode)".
  final bool testMode;

  Map<String, Object?> toJson() => _$AiCapabilityStatusDtoToJson(this);
}
