// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ai_status_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AiStatusDto _$AiStatusDtoFromJson(Map<String, dynamic> json) => AiStatusDto(
  capabilities: (json['capabilities'] as List<dynamic>)
      .map((e) => AiCapabilityStatusDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  quota: AiQuotaDto.fromJson(json['quota'] as Map<String, dynamic>),
);

Map<String, dynamic> _$AiStatusDtoToJson(AiStatusDto instance) =>
    <String, dynamic>{
      'capabilities': instance.capabilities,
      'quota': instance.quota,
    };
