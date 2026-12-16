// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_settings_dto.dart';

part 'put_api_v1_admin_ai_limits_response.g.dart';

@JsonSerializable()
class PutApiV1AdminAiLimitsResponse {
  const PutApiV1AdminAiLimitsResponse({
    required this.data,
    this.meta,
  });
  
  factory PutApiV1AdminAiLimitsResponse.fromJson(Map<String, Object?> json) => _$PutApiV1AdminAiLimitsResponseFromJson(json);
  
  final AiSettingsDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PutApiV1AdminAiLimitsResponseToJson(this);
}
