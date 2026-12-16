// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_ai_settings_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminAiSettingsResponse _$GetApiV1AdminAiSettingsResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminAiSettingsResponse(
  data: AiSettingsDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminAiSettingsResponseToJson(
  GetApiV1AdminAiSettingsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
