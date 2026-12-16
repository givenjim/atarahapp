// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'creative_card_dto.dart';

part 'get_api_v1_economy_rising_talent_response.g.dart';

@JsonSerializable()
class GetApiV1EconomyRisingTalentResponse {
  const GetApiV1EconomyRisingTalentResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1EconomyRisingTalentResponse.fromJson(Map<String, Object?> json) => _$GetApiV1EconomyRisingTalentResponseFromJson(json);
  
  final List<CreativeCardDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1EconomyRisingTalentResponseToJson(this);
}
