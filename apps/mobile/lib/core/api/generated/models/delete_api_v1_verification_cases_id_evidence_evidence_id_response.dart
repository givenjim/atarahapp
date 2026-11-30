// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'case_view_dto.dart';

part 'delete_api_v1_verification_cases_id_evidence_evidence_id_response.g.dart';

@JsonSerializable()
class DeleteApiV1VerificationCasesIdEvidenceEvidenceIdResponse {
  const DeleteApiV1VerificationCasesIdEvidenceEvidenceIdResponse({
    required this.data,
    this.meta,
  });

  factory DeleteApiV1VerificationCasesIdEvidenceEvidenceIdResponse.fromJson(
    Map<String, Object?> json,
  ) => _$DeleteApiV1VerificationCasesIdEvidenceEvidenceIdResponseFromJson(json);

  final CaseViewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$DeleteApiV1VerificationCasesIdEvidenceEvidenceIdResponseToJson(this);
}
