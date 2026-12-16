// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_tone_dto_tone.dart';

part 'ai_tone_dto.g.dart';

@JsonSerializable()
class AiToneDto {
  const AiToneDto({
    this.tone,
  });
  
  factory AiToneDto.fromJson(Map<String, Object?> json) => _$AiToneDtoFromJson(json);
  
  /// Default depends on the feature.
  final AiToneDtoTone? tone;

  Map<String, Object?> toJson() => _$AiToneDtoToJson(this);
}
