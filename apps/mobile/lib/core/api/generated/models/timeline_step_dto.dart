// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'timeline_step_dto_key.dart';
import 'timeline_step_dto_state.dart';

part 'timeline_step_dto.g.dart';

@JsonSerializable()
class TimelineStepDto {
  const TimelineStepDto({
    required this.key,
    required this.label,
    required this.state,
    this.at,
  });

  factory TimelineStepDto.fromJson(Map<String, Object?> json) =>
      _$TimelineStepDtoFromJson(json);

  final TimelineStepDtoKey key;
  final String label;
  final TimelineStepDtoState state;
  final DateTime? at;

  Map<String, Object?> toJson() => _$TimelineStepDtoToJson(this);
}
