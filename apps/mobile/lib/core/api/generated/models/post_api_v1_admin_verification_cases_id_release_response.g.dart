// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_verification_cases_id_release_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminVerificationCasesIdReleaseResponse
_$PostApiV1AdminVerificationCasesIdReleaseResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminVerificationCasesIdReleaseResponse(
  data: AdminCaseDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminVerificationCasesIdReleaseResponseToJson(
  PostApiV1AdminVerificationCasesIdReleaseResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
