// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_verification_cases_id_reject_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminVerificationCasesIdRejectResponse
_$PostApiV1AdminVerificationCasesIdRejectResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminVerificationCasesIdRejectResponse(
  data: AdminCaseDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminVerificationCasesIdRejectResponseToJson(
  PostApiV1AdminVerificationCasesIdRejectResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
