// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'requirement_state_dto.g.dart';

@JsonSerializable()
class RequirementStateDto {
  const RequirementStateDto({
    required this.key,
    required this.label,
    required this.description,
    required this.minCount,
    required this.count,
    required this.met,
  });

  factory RequirementStateDto.fromJson(Map<String, Object?> json) =>
      _$RequirementStateDtoFromJson(json);

  final String key;
  final String label;
  final String description;

  /// How many items are needed.
  final num minCount;

  /// How many are attached (capped at minCount).
  final num count;
  final bool met;

  Map<String, Object?> toJson() => _$RequirementStateDtoToJson(this);
}
