// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_verification_cases_id_approve_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminVerificationCasesIdApproveResponse
_$PostApiV1AdminVerificationCasesIdApproveResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminVerificationCasesIdApproveResponse(
  data: AdminCaseDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminVerificationCasesIdApproveResponseToJson(
  PostApiV1AdminVerificationCasesIdApproveResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
