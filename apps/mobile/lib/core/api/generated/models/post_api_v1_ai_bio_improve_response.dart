// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'bio_suggestion_dto.dart';

part 'post_api_v1_ai_bio_improve_response.g.dart';

@JsonSerializable()
class PostApiV1AiBioImproveResponse {
  const PostApiV1AiBioImproveResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AiBioImproveResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AiBioImproveResponseFromJson(json);
  
  final BioSuggestionDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AiBioImproveResponseToJson(this);
}
