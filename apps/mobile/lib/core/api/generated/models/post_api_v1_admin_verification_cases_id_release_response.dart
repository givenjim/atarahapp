// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_case_detail_dto.dart';

part 'post_api_v1_admin_verification_cases_id_release_response.g.dart';

@JsonSerializable()
class PostApiV1AdminVerificationCasesIdReleaseResponse {
  const PostApiV1AdminVerificationCasesIdReleaseResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1AdminVerificationCasesIdReleaseResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1AdminVerificationCasesIdReleaseResponseFromJson(json);

  final AdminCaseDetailDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1AdminVerificationCasesIdReleaseResponseToJson(this);
}
