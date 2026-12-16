// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'project_suggestion_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ProjectSuggestionDto _$ProjectSuggestionDtoFromJson(
  Map<String, dynamic> json,
) => ProjectSuggestionDto(
  aiAssisted: json['aiAssisted'] as bool,
  applied: json['applied'] as bool,
  testMode: json['testMode'] as bool,
  interactionId: json['interactionId'] as String,
  templateVersion: json['templateVersion'] as String,
  projectId: json['projectId'] as String,
  current: json['current'] as String?,
  suggestion: json['suggestion'] as String,
  tone: json['tone'] as String,
);

Map<String, dynamic> _$ProjectSuggestionDtoToJson(
  ProjectSuggestionDto instance,
) => <String, dynamic>{
  'aiAssisted': instance.aiAssisted,
  'applied': instance.applied,
  'testMode': instance.testMode,
  'interactionId': instance.interactionId,
  'templateVersion': instance.templateVersion,
  'projectId': instance.projectId,
  'current': instance.current,
  'suggestion': instance.suggestion,
  'tone': instance.tone,
};
