// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_usage_dto.dart';

part 'get_api_v1_admin_ai_usage_response.g.dart';

@JsonSerializable()
class GetApiV1AdminAiUsageResponse {
  const GetApiV1AdminAiUsageResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminAiUsageResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminAiUsageResponseFromJson(json);
  
  final AiUsageDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminAiUsageResponseToJson(this);
}
