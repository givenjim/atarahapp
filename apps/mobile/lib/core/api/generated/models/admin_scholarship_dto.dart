// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_scholarship_dto_category.dart';
import 'admin_scholarship_dto_status.dart';

part 'admin_scholarship_dto.g.dart';

@JsonSerializable()
class AdminScholarshipDto {
  const AdminScholarshipDto({
    required this.id,
    required this.category,
    required this.institution,
    required this.statement,
    required this.hasEvidence,
    required this.status,
    required this.createdAt,
    required this.applicantId,
    required this.applicantName,
    required this.alreadyEntitled,
    this.decisionNote,
    this.grantedMonths,
    this.decidedAt,
    this.applicantEmail,
    this.reviewerId,
  });

  factory AdminScholarshipDto.fromJson(Map<String, Object?> json) =>
      _$AdminScholarshipDtoFromJson(json);

  final String id;
  final AdminScholarshipDtoCategory category;
  final String institution;
  final String statement;
  final bool hasEvidence;
  final AdminScholarshipDtoStatus status;
  final String? decisionNote;
  final num? grantedMonths;
  final DateTime createdAt;
  final DateTime? decidedAt;
  final String applicantId;
  final String applicantName;
  final String? applicantEmail;
  final String? reviewerId;

  /// The applicant already has live Pro; approval would be refused.
  final bool alreadyEntitled;

  Map<String, Object?> toJson() => _$AdminScholarshipDtoToJson(this);
}
