// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'learn_next_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LearnNextDto _$LearnNextDtoFromJson(Map<String, dynamic> json) => LearnNextDto(
  aiAssisted: json['aiAssisted'] as bool,
  applied: json['applied'] as bool,
  testMode: json['testMode'] as bool,
  interactionId: json['interactionId'] as String,
  templateVersion: json['templateVersion'] as String,
  recommendations: (json['recommendations'] as List<dynamic>)
      .map((e) => LearnRecommendationDto.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$LearnNextDtoToJson(LearnNextDto instance) =>
    <String, dynamic>{
      'aiAssisted': instance.aiAssisted,
      'applied': instance.applied,
      'testMode': instance.testMode,
      'interactionId': instance.interactionId,
      'templateVersion': instance.templateVersion,
      'recommendations': instance.recommendations,
    };
