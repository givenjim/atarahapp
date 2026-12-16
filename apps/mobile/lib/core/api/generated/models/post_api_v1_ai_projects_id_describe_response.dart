// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'project_suggestion_dto.dart';

part 'post_api_v1_ai_projects_id_describe_response.g.dart';

@JsonSerializable()
class PostApiV1AiProjectsIdDescribeResponse {
  const PostApiV1AiProjectsIdDescribeResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AiProjectsIdDescribeResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AiProjectsIdDescribeResponseFromJson(json);
  
  final ProjectSuggestionDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AiProjectsIdDescribeResponseToJson(this);
}
