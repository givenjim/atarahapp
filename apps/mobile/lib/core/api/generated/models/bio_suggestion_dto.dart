// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'bio_suggestion_dto.g.dart';

@JsonSerializable()
class BioSuggestionDto {
  const BioSuggestionDto({
    required this.aiAssisted,
    required this.applied,
    required this.testMode,
    required this.interactionId,
    required this.templateVersion,
    required this.current,
    required this.suggestion,
    required this.tone,
    required this.maxLength,
  });
  
  factory BioSuggestionDto.fromJson(Map<String, Object?> json) => _$BioSuggestionDtoFromJson(json);
  
  /// Always true: label the text "AI-assisted".
  final bool aiAssisted;

  /// Always false: nothing is written until the member applies it.
  final bool applied;

  /// True when the fake provider answered: label "AI preview (test mode)".
  final bool testMode;
  final String interactionId;
  final String templateVersion;

  /// The bio as it is now (null if empty).
  final String? current;
  final String suggestion;

  /// professional | warm | short
  final String tone;

  /// Longest bio the profile accepts.
  final num maxLength;

  Map<String, Object?> toJson() => _$BioSuggestionDtoToJson(this);
}
