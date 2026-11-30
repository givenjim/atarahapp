// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_verification_cases_id_request_info_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminVerificationCasesIdRequestInfoResponse
_$PostApiV1AdminVerificationCasesIdRequestInfoResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminVerificationCasesIdRequestInfoResponse(
  data: AdminCaseDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic>
_$PostApiV1AdminVerificationCasesIdRequestInfoResponseToJson(
  PostApiV1AdminVerificationCasesIdRequestInfoResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
