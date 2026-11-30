// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'scholarship_application_dto_category.dart';
import 'scholarship_application_dto_status.dart';

part 'scholarship_application_dto.g.dart';

@JsonSerializable()
class ScholarshipApplicationDto {
  const ScholarshipApplicationDto({
    required this.id,
    required this.category,
    required this.institution,
    required this.statement,
    required this.hasEvidence,
    required this.status,
    required this.createdAt,
    this.decisionNote,
    this.grantedMonths,
    this.decidedAt,
  });

  factory ScholarshipApplicationDto.fromJson(Map<String, Object?> json) =>
      _$ScholarshipApplicationDtoFromJson(json);

  final String id;
  final ScholarshipApplicationDtoCategory category;
  final String institution;
  final String statement;
  final bool hasEvidence;
  final ScholarshipApplicationDtoStatus status;
  final String? decisionNote;
  final num? grantedMonths;
  final DateTime createdAt;
  final DateTime? decidedAt;

  Map<String, Object?> toJson() => _$ScholarshipApplicationDtoToJson(this);
}
