// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'learn_recommendation_dto.g.dart';

@JsonSerializable()
class LearnRecommendationDto {
  const LearnRecommendationDto({
    required this.contentId,
    required this.title,
    required this.type,
    required this.level,
    required this.summary,
    required this.reason,
  });
  
  factory LearnRecommendationDto.fromJson(Map<String, Object?> json) => _$LearnRecommendationDtoFromJson(json);
  
  final String contentId;
  final String title;
  final String type;
  final String level;
  final String summary;

  /// Why this fits the member (AI-assisted).
  final String reason;

  Map<String, Object?> toJson() => _$LearnRecommendationDtoToJson(this);
}
