// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'opp_explanation_dto.dart';

part 'post_api_v1_ai_opportunities_id_explain_response.g.dart';

@JsonSerializable()
class PostApiV1AiOpportunitiesIdExplainResponse {
  const PostApiV1AiOpportunitiesIdExplainResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AiOpportunitiesIdExplainResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AiOpportunitiesIdExplainResponseFromJson(json);
  
  final OppExplanationDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AiOpportunitiesIdExplainResponseToJson(this);
}
