// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'create_rising_talent_dto.g.dart';

@JsonSerializable()
class CreateRisingTalentDto {
  const CreateRisingTalentDto({
    required this.handle,
    required this.reason,
  });
  
  factory CreateRisingTalentDto.fromJson(Map<String, Object?> json) => _$CreateRisingTalentDtoFromJson(json);
  
  /// Handle of the member to feature (with or without @).
  final String handle;

  /// Why this member is featured, in words. Required; popularity alone is not a reason.
  final String reason;

  Map<String, Object?> toJson() => _$CreateRisingTalentDtoToJson(this);
}
