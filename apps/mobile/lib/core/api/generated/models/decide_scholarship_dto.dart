// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'decide_scholarship_dto.g.dart';

@JsonSerializable()
class DecideScholarshipDto {
  const DecideScholarshipDto({
    required this.note,
    this.months,
  });
  
  factory DecideScholarshipDto.fromJson(Map<String, Object?> json) => _$DecideScholarshipDtoFromJson(json);
  
  /// Approval only. Defaults to the platform setting (6 months).
  final num? months;

  /// Shown to the member. Required.
  final String note;

  Map<String, Object?> toJson() => _$DecideScholarshipDtoToJson(this);
}
