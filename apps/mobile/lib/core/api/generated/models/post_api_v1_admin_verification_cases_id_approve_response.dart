// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_case_detail_dto.dart';

part 'post_api_v1_admin_verification_cases_id_approve_response.g.dart';

@JsonSerializable()
class PostApiV1AdminVerificationCasesIdApproveResponse {
  const PostApiV1AdminVerificationCasesIdApproveResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1AdminVerificationCasesIdApproveResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1AdminVerificationCasesIdApproveResponseFromJson(json);

  final AdminCaseDetailDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1AdminVerificationCasesIdApproveResponseToJson(this);
}
