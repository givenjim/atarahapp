// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_verification_cases_id_revoke_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminVerificationCasesIdRevokeResponse
_$PostApiV1AdminVerificationCasesIdRevokeResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminVerificationCasesIdRevokeResponse(
  data: AdminCaseDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminVerificationCasesIdRevokeResponseToJson(
  PostApiV1AdminVerificationCasesIdRevokeResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
