// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_verification_cases_id_claim_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminVerificationCasesIdClaimResponse
_$PostApiV1AdminVerificationCasesIdClaimResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminVerificationCasesIdClaimResponse(
  data: AdminCaseDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminVerificationCasesIdClaimResponseToJson(
  PostApiV1AdminVerificationCasesIdClaimResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
