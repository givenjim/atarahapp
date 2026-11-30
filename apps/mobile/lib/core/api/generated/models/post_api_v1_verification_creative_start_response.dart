// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'case_view_dto.dart';

part 'post_api_v1_verification_creative_start_response.g.dart';

@JsonSerializable()
class PostApiV1VerificationCreativeStartResponse {
  const PostApiV1VerificationCreativeStartResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1VerificationCreativeStartResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1VerificationCreativeStartResponseFromJson(json);

  final CaseViewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1VerificationCreativeStartResponseToJson(this);
}
