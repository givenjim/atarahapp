// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_verification_cases_id_evidence_evidence_id_access_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponse
_$PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponse(
  data: EvidenceAccessDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic>
_$PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponseToJson(
  PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
