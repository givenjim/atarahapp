// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_verification_cases_id_references_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1VerificationCasesIdReferencesResponse
_$PostApiV1VerificationCasesIdReferencesResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1VerificationCasesIdReferencesResponse(
  data: CaseViewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1VerificationCasesIdReferencesResponseToJson(
  PostApiV1VerificationCasesIdReferencesResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
