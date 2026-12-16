// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ai_usage_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AiUsageDto _$AiUsageDtoFromJson(Map<String, dynamic> json) => AiUsageDto(
  from: json['from'] as String,
  to: json['to'] as String,
  total: json['total'] as num,
  uniqueMembers: json['uniqueMembers'] as num,
  testModeCalls: json['testModeCalls'] as num,
  byCapability: (json['byCapability'] as List<dynamic>)
      .map((e) => AiCapabilityUsageDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  byOutcome: Map<String, num>.from(json['byOutcome'] as Map),
  byDay: (json['byDay'] as List<dynamic>)
      .map((e) => AiDayCountDto.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$AiUsageDtoToJson(AiUsageDto instance) =>
    <String, dynamic>{
      'from': instance.from,
      'to': instance.to,
      'total': instance.total,
      'uniqueMembers': instance.uniqueMembers,
      'testModeCalls': instance.testModeCalls,
      'byCapability': instance.byCapability,
      'byOutcome': instance.byOutcome,
      'byDay': instance.byDay,
    };
