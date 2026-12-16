// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_flag_dto.dart';

part 'patch_api_v1_admin_ai_flags_key_response.g.dart';

@JsonSerializable()
class PatchApiV1AdminAiFlagsKeyResponse {
  const PatchApiV1AdminAiFlagsKeyResponse({
    required this.data,
    this.meta,
  });
  
  factory PatchApiV1AdminAiFlagsKeyResponse.fromJson(Map<String, Object?> json) => _$PatchApiV1AdminAiFlagsKeyResponseFromJson(json);
  
  final AiFlagDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PatchApiV1AdminAiFlagsKeyResponseToJson(this);
}
