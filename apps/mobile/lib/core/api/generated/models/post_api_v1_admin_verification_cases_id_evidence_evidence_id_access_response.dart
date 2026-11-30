// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'evidence_access_dto.dart';

part 'post_api_v1_admin_verification_cases_id_evidence_evidence_id_access_response.g.dart';

@JsonSerializable()
class PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponse {
  const PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponse.fromJson(
    Map<String, Object?> json,
  ) =>
      _$PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponseFromJson(
        json,
      );

  final EvidenceAccessDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponseToJson(
        this,
      );
}
