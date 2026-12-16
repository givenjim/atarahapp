// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_ai_usage_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminAiUsageResponse _$GetApiV1AdminAiUsageResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminAiUsageResponse(
  data: AiUsageDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminAiUsageResponseToJson(
  GetApiV1AdminAiUsageResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
