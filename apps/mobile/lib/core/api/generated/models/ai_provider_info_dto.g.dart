// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ai_provider_info_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AiProviderInfoDto _$AiProviderInfoDtoFromJson(Map<String, dynamic> json) =>
    AiProviderInfoDto(
      active: AiProviderInfoDtoActive.fromJson(json['active'] as String),
      model: json['model'] as String,
      keyConfigured: json['keyConfigured'] as bool,
      reference: json['reference'] as String,
      testMode: json['testMode'] as bool,
    );

Map<String, dynamic> _$AiProviderInfoDtoToJson(AiProviderInfoDto instance) =>
    <String, dynamic>{
      'active': instance.active,
      'model': instance.model,
      'keyConfigured': instance.keyConfigured,
      'reference': instance.reference,
      'testMode': instance.testMode,
    };
