// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'case_view_dto.dart';

part 'post_api_v1_verification_cases_id_references_response.g.dart';

@JsonSerializable()
class PostApiV1VerificationCasesIdReferencesResponse {
  const PostApiV1VerificationCasesIdReferencesResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1VerificationCasesIdReferencesResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1VerificationCasesIdReferencesResponseFromJson(json);

  final CaseViewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1VerificationCasesIdReferencesResponseToJson(this);
}
