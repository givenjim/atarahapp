// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_settings_dto.dart';

part 'get_api_v1_admin_ai_settings_response.g.dart';

@JsonSerializable()
class GetApiV1AdminAiSettingsResponse {
  const GetApiV1AdminAiSettingsResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminAiSettingsResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminAiSettingsResponseFromJson(json);
  
  final AiSettingsDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminAiSettingsResponseToJson(this);
}
