// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'moderate_feedback_dto.g.dart';

@JsonSerializable()
class ModerateFeedbackDto {
  const ModerateFeedbackDto({
    required this.reason,
  });
  
  factory ModerateFeedbackDto.fromJson(Map<String, Object?> json) => _$ModerateFeedbackDtoFromJson(json);
  
  final String reason;

  Map<String, Object?> toJson() => _$ModerateFeedbackDtoToJson(this);
}
