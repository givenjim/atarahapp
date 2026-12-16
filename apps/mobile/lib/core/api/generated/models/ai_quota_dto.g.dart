// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ai_quota_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AiQuotaDto _$AiQuotaDtoFromJson(Map<String, dynamic> json) => AiQuotaDto(
  plan: AiQuotaDtoPlan.fromJson(json['plan'] as String),
  used: json['used'] as num,
  cap: json['cap'] as num,
);

Map<String, dynamic> _$AiQuotaDtoToJson(AiQuotaDto instance) =>
    <String, dynamic>{
      'plan': instance.plan,
      'used': instance.used,
      'cap': instance.cap,
    };
