// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'case_view_dto.dart';

part 'post_api_v1_verification_cases_id_references_reference_id_resend_response.g.dart';

@JsonSerializable()
class PostApiV1VerificationCasesIdReferencesReferenceIdResendResponse {
  const PostApiV1VerificationCasesIdReferencesReferenceIdResendResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1VerificationCasesIdReferencesReferenceIdResendResponse.fromJson(
    Map<String, Object?> json,
  ) =>
      _$PostApiV1VerificationCasesIdReferencesReferenceIdResendResponseFromJson(
        json,
      );

  final CaseViewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1VerificationCasesIdReferencesReferenceIdResendResponseToJson(
        this,
      );
}
