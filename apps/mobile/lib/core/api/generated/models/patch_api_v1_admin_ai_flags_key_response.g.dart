// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'patch_api_v1_admin_ai_flags_key_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PatchApiV1AdminAiFlagsKeyResponse _$PatchApiV1AdminAiFlagsKeyResponseFromJson(
  Map<String, dynamic> json,
) => PatchApiV1AdminAiFlagsKeyResponse(
  data: AiFlagDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PatchApiV1AdminAiFlagsKeyResponseToJson(
  PatchApiV1AdminAiFlagsKeyResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
