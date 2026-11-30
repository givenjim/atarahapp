// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_verification_cases_id_submit_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1VerificationCasesIdSubmitResponse
_$PostApiV1VerificationCasesIdSubmitResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1VerificationCasesIdSubmitResponse(
  data: CaseViewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1VerificationCasesIdSubmitResponseToJson(
  PostApiV1VerificationCasesIdSubmitResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
