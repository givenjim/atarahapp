// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_verification_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1VerificationResponse _$GetApiV1VerificationResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1VerificationResponse(
  data: VerificationOverviewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1VerificationResponseToJson(
  GetApiV1VerificationResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
