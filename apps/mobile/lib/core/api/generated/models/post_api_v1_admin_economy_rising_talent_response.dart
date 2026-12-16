// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_rising_talent_dto.dart';

part 'post_api_v1_admin_economy_rising_talent_response.g.dart';

@JsonSerializable()
class PostApiV1AdminEconomyRisingTalentResponse {
  const PostApiV1AdminEconomyRisingTalentResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AdminEconomyRisingTalentResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AdminEconomyRisingTalentResponseFromJson(json);
  
  final AdminRisingTalentDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AdminEconomyRisingTalentResponseToJson(this);
}
