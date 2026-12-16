// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ai_settings_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AiSettingsDto _$AiSettingsDtoFromJson(Map<String, dynamic> json) =>
    AiSettingsDto(
      provider: AiProviderInfoDto.fromJson(
        json['provider'] as Map<String, dynamic>,
      ),
      flags: (json['flags'] as List<dynamic>)
          .map((e) => AiFlagDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      limits: AiLimitsDto.fromJson(json['limits'] as Map<String, dynamic>),
    );

Map<String, dynamic> _$AiSettingsDtoToJson(AiSettingsDto instance) =>
    <String, dynamic>{
      'provider': instance.provider,
      'flags': instance.flags,
      'limits': instance.limits,
    };
