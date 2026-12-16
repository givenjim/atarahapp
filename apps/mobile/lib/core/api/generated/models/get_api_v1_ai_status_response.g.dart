// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_ai_status_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AiStatusResponse _$GetApiV1AiStatusResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AiStatusResponse(
  data: AiStatusDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AiStatusResponseToJson(
  GetApiV1AiStatusResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
