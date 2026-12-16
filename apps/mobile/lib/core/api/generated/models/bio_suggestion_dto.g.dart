// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'bio_suggestion_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BioSuggestionDto _$BioSuggestionDtoFromJson(Map<String, dynamic> json) =>
    BioSuggestionDto(
      aiAssisted: json['aiAssisted'] as bool,
      applied: json['applied'] as bool,
      testMode: json['testMode'] as bool,
      interactionId: json['interactionId'] as String,
      templateVersion: json['templateVersion'] as String,
      current: json['current'] as String?,
      suggestion: json['suggestion'] as String,
      tone: json['tone'] as String,
      maxLength: json['maxLength'] as num,
    );

Map<String, dynamic> _$BioSuggestionDtoToJson(BioSuggestionDto instance) =>
    <String, dynamic>{
      'aiAssisted': instance.aiAssisted,
      'applied': instance.applied,
      'testMode': instance.testMode,
      'interactionId': instance.interactionId,
      'templateVersion': instance.templateVersion,
      'current': instance.current,
      'suggestion': instance.suggestion,
      'tone': instance.tone,
      'maxLength': instance.maxLength,
    };
