// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'project_suggestion_dto.g.dart';

@JsonSerializable()
class ProjectSuggestionDto {
  const ProjectSuggestionDto({
    required this.aiAssisted,
    required this.applied,
    required this.testMode,
    required this.interactionId,
    required this.templateVersion,
    required this.projectId,
    required this.current,
    required this.suggestion,
    required this.tone,
  });
  
  factory ProjectSuggestionDto.fromJson(Map<String, Object?> json) => _$ProjectSuggestionDtoFromJson(json);
  
  /// Always true: label the text "AI-assisted".
  final bool aiAssisted;

  /// Always false: nothing is written until the member applies it.
  final bool applied;

  /// True when the fake provider answered: label "AI preview (test mode)".
  final bool testMode;
  final String interactionId;
  final String templateVersion;
  final String projectId;
  final String? current;
  final String suggestion;

  /// professional | warm | short
  final String tone;

  Map<String, Object?> toJson() => _$ProjectSuggestionDtoToJson(this);
}
