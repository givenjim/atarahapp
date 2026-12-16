// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'put_api_v1_admin_ai_limits_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PutApiV1AdminAiLimitsResponse _$PutApiV1AdminAiLimitsResponseFromJson(
  Map<String, dynamic> json,
) => PutApiV1AdminAiLimitsResponse(
  data: AiSettingsDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PutApiV1AdminAiLimitsResponseToJson(
  PutApiV1AdminAiLimitsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
