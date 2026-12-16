// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_provider_info_dto_active.dart';

part 'ai_provider_info_dto.g.dart';

@JsonSerializable()
class AiProviderInfoDto {
  const AiProviderInfoDto({
    required this.active,
    required this.model,
    required this.keyConfigured,
    required this.reference,
    required this.testMode,
  });
  
  factory AiProviderInfoDto.fromJson(Map<String, Object?> json) => _$AiProviderInfoDtoFromJson(json);
  
  final AiProviderInfoDtoActive active;
  final String model;

  /// A real provider key is present in the secret store (the key itself is never shown).
  final bool keyConfigured;

  /// Setting `ai.provider.reference`: which adapter the owner selected.
  final String reference;

  /// The fake provider is answering (dev/test only).
  final bool testMode;

  Map<String, Object?> toJson() => _$AiProviderInfoDtoToJson(this);
}
