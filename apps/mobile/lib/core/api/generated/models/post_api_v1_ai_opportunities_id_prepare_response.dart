// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'prepare_result_dto.dart';

part 'post_api_v1_ai_opportunities_id_prepare_response.g.dart';

@JsonSerializable()
class PostApiV1AiOpportunitiesIdPrepareResponse {
  const PostApiV1AiOpportunitiesIdPrepareResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AiOpportunitiesIdPrepareResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AiOpportunitiesIdPrepareResponseFromJson(json);
  
  final PrepareResultDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AiOpportunitiesIdPrepareResponseToJson(this);
}
