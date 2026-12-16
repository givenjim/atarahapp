// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'access_review_dto.dart';

part 'get_api_v1_admin_security_access_review_response.g.dart';

@JsonSerializable()
class GetApiV1AdminSecurityAccessReviewResponse {
  const GetApiV1AdminSecurityAccessReviewResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminSecurityAccessReviewResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminSecurityAccessReviewResponseFromJson(json);
  
  final AccessReviewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminSecurityAccessReviewResponseToJson(this);
}
