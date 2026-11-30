// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_verification_cases_id_evidence_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1VerificationCasesIdEvidenceResponse
_$PostApiV1VerificationCasesIdEvidenceResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1VerificationCasesIdEvidenceResponse(
  data: CaseViewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1VerificationCasesIdEvidenceResponseToJson(
  PostApiV1VerificationCasesIdEvidenceResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
