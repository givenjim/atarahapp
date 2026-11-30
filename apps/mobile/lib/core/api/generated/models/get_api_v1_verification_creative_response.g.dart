// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_verification_creative_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1VerificationCreativeResponse
_$GetApiV1VerificationCreativeResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1VerificationCreativeResponse(
      data: CaseViewDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1VerificationCreativeResponseToJson(
  GetApiV1VerificationCreativeResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
