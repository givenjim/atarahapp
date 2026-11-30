// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_verification_sla_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminVerificationSlaResponse
_$GetApiV1AdminVerificationSlaResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminVerificationSlaResponse(
      data: AdminSlaDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminVerificationSlaResponseToJson(
  GetApiV1AdminVerificationSlaResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
