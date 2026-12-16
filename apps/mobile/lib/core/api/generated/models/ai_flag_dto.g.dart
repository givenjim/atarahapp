// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ai_flag_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AiFlagDto _$AiFlagDtoFromJson(Map<String, dynamic> json) => AiFlagDto(
  key: json['key'] as String,
  description: json['description'] as String,
  enabled: json['enabled'] as bool,
  capabilities: (json['capabilities'] as List<dynamic>)
      .map((e) => e as String)
      .toList(),
);

Map<String, dynamic> _$AiFlagDtoToJson(AiFlagDto instance) => <String, dynamic>{
  'key': instance.key,
  'description': instance.description,
  'enabled': instance.enabled,
  'capabilities': instance.capabilities,
};
