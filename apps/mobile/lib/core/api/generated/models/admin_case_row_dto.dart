// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'verification_status.dart';
import 'verification_subject_type.dart';

part 'admin_case_row_dto.g.dart';

@JsonSerializable()
class AdminCaseRowDto {
  const AdminCaseRowDto({
    required this.id,
    required this.subjectType,
    required this.status,
    required this.applicantName,
    required this.ageHours,
    required this.overdue,
    required this.isOwnCase,
    required this.assignedToMe,
    this.applicantHandle,
    this.subjectLabel,
    this.submittedAt,
    this.slaDueAt,
    this.reviewerId,
    this.reviewerName,
    this.expiresAt,
  });

  factory AdminCaseRowDto.fromJson(Map<String, Object?> json) =>
      _$AdminCaseRowDtoFromJson(json);

  final String id;
  final VerificationSubjectType subjectType;
  final VerificationStatus status;
  final String applicantName;
  final String? applicantHandle;
  final String? subjectLabel;
  final DateTime? submittedAt;

  /// Hours since submission (0 for a draft).
  final num ageHours;
  final DateTime? slaDueAt;
  final bool overdue;
  final String? reviewerId;
  final String? reviewerName;

  /// The caller is the applicant, so cannot review this case.
  final bool isOwnCase;

  /// The caller is the assigned reviewer.
  final bool assignedToMe;
  final DateTime? expiresAt;

  Map<String, Object?> toJson() => _$AdminCaseRowDtoToJson(this);
}
