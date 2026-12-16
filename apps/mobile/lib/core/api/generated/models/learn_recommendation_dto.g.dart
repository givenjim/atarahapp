// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'learn_recommendation_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LearnRecommendationDto _$LearnRecommendationDtoFromJson(
  Map<String, dynamic> json,
) => LearnRecommendationDto(
  contentId: json['contentId'] as String,
  title: json['title'] as String,
  type: json['type'] as String,
  level: json['level'] as String,
  summary: json['summary'] as String,
  reason: json['reason'] as String,
);

Map<String, dynamic> _$LearnRecommendationDtoToJson(
  LearnRecommendationDto instance,
) => <String, dynamic>{
  'contentId': instance.contentId,
  'title': instance.title,
  'type': instance.type,
  'level': instance.level,
  'summary': instance.summary,
  'reason': instance.reason,
};
