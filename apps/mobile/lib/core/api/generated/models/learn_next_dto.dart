// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'learn_recommendation_dto.dart';

part 'learn_next_dto.g.dart';

@JsonSerializable()
class LearnNextDto {
  const LearnNextDto({
    required this.aiAssisted,
    required this.applied,
    required this.testMode,
    required this.interactionId,
    required this.templateVersion,
    required this.recommendations,
  });
  
  factory LearnNextDto.fromJson(Map<String, Object?> json) => _$LearnNextDtoFromJson(json);
  
  /// Always true: label the text "AI-assisted".
  final bool aiAssisted;

  /// Always false: nothing is written until the member applies it.
  final bool applied;

  /// True when the fake provider answered: label "AI preview (test mode)".
  final bool testMode;
  final String interactionId;
  final String templateVersion;
  final List<LearnRecommendationDto> recommendations;

  Map<String, Object?> toJson() => _$LearnNextDtoToJson(this);
}
