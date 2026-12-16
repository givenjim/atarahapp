// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'learn_next_dto.dart';

part 'post_api_v1_ai_learn_next_response.g.dart';

@JsonSerializable()
class PostApiV1AiLearnNextResponse {
  const PostApiV1AiLearnNextResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AiLearnNextResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AiLearnNextResponseFromJson(json);
  
  final LearnNextDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AiLearnNextResponseToJson(this);
}
