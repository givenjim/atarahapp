// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ai_capability_usage_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AiCapabilityUsageDto _$AiCapabilityUsageDtoFromJson(
  Map<String, dynamic> json,
) => AiCapabilityUsageDto(
  capability: json['capability'] as String,
  total: json['total'] as num,
  ok: json['ok'] as num,
  blocked: json['blocked'] as num,
  failed: json['failed'] as num,
  limited: json['limited'] as num,
  inputTokens: json['inputTokens'] as num,
  outputTokens: json['outputTokens'] as num,
  avgLatencyMs: json['avgLatencyMs'] as num,
);

Map<String, dynamic> _$AiCapabilityUsageDtoToJson(
  AiCapabilityUsageDto instance,
) => <String, dynamic>{
  'capability': instance.capability,
  'total': instance.total,
  'ok': instance.ok,
  'blocked': instance.blocked,
  'failed': instance.failed,
  'limited': instance.limited,
  'inputTokens': instance.inputTokens,
  'outputTokens': instance.outputTokens,
  'avgLatencyMs': instance.avgLatencyMs,
};
