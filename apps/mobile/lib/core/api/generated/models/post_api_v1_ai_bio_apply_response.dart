// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'applied_bio_dto.dart';

part 'post_api_v1_ai_bio_apply_response.g.dart';

@JsonSerializable()
class PostApiV1AiBioApplyResponse {
  const PostApiV1AiBioApplyResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AiBioApplyResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AiBioApplyResponseFromJson(json);
  
  final AppliedBioDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AiBioApplyResponseToJson(this);
}
