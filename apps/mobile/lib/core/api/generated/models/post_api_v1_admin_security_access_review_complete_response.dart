// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'access_review_dto.dart';

part 'post_api_v1_admin_security_access_review_complete_response.g.dart';

@JsonSerializable()
class PostApiV1AdminSecurityAccessReviewCompleteResponse {
  const PostApiV1AdminSecurityAccessReviewCompleteResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AdminSecurityAccessReviewCompleteResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AdminSecurityAccessReviewCompleteResponseFromJson(json);
  
  final AccessReviewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AdminSecurityAccessReviewCompleteResponseToJson(this);
}
