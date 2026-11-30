// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_verification_cases_id_references_reference_id_resend_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1VerificationCasesIdReferencesReferenceIdResendResponse
_$PostApiV1VerificationCasesIdReferencesReferenceIdResendResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1VerificationCasesIdReferencesReferenceIdResendResponse(
  data: CaseViewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic>
_$PostApiV1VerificationCasesIdReferencesReferenceIdResendResponseToJson(
  PostApiV1VerificationCasesIdReferencesReferenceIdResendResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
