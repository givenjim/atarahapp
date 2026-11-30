// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_verification_creative_start_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1VerificationCreativeStartResponse
_$PostApiV1VerificationCreativeStartResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1VerificationCreativeStartResponse(
  data: CaseViewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1VerificationCreativeStartResponseToJson(
  PostApiV1VerificationCreativeStartResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
