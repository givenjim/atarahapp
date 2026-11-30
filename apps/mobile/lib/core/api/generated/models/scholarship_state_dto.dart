// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'scholarship_state_dto_status.dart';

part 'scholarship_state_dto.g.dart';

@JsonSerializable()
class ScholarshipStateDto {
  const ScholarshipStateDto({
    required this.status,
    required this.canApply,
    required this.criteria,
    this.applicationId,
    this.decisionNote,
  });

  factory ScholarshipStateDto.fromJson(Map<String, Object?> json) =>
      _$ScholarshipStateDtoFromJson(json);

  /// The status of the latest application, or NONE.
  final ScholarshipStateDtoStatus status;

  /// False while an application is open or the member already has Pro.
  final bool canApply;
  final String? applicationId;
  final String? decisionNote;

  /// Neutral description of who may apply. The product owner supplies the final criteria (Master Prompt section 12).
  final String criteria;

  Map<String, Object?> toJson() => _$ScholarshipStateDtoToJson(this);
}
