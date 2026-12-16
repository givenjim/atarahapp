// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'opp_explanation_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OppExplanationDto _$OppExplanationDtoFromJson(Map<String, dynamic> json) =>
    OppExplanationDto(
      aiAssisted: json['aiAssisted'] as bool,
      applied: json['applied'] as bool,
      testMode: json['testMode'] as bool,
      interactionId: json['interactionId'] as String,
      templateVersion: json['templateVersion'] as String,
      opportunityId: json['opportunityId'] as String,
      summary: json['summary'] as String,
      keyPoints: (json['keyPoints'] as List<dynamic>)
          .map((e) => e as String)
          .toList(),
      prepare: (json['prepare'] as List<dynamic>)
          .map((e) => e as String)
          .toList(),
      timing: json['timing'] as String,
      points: (json['points'] as List<dynamic>)
          .map((e) => OppPointDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      verdict: json['verdict'] as String,
      met: (json['met'] as List<dynamic>).map((e) => e as String).toList(),
      missing: (json['missing'] as List<dynamic>)
          .map((e) => OppGapItemDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    );

Map<String, dynamic> _$OppExplanationDtoToJson(OppExplanationDto instance) =>
    <String, dynamic>{
      'aiAssisted': instance.aiAssisted,
      'applied': instance.applied,
      'testMode': instance.testMode,
      'interactionId': instance.interactionId,
      'templateVersion': instance.templateVersion,
      'opportunityId': instance.opportunityId,
      'summary': instance.summary,
      'keyPoints': instance.keyPoints,
      'prepare': instance.prepare,
      'timing': instance.timing,
      'points': instance.points,
      'verdict': instance.verdict,
      'met': instance.met,
      'missing': instance.missing,
    };
