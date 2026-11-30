// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_event_dto.dart';
import 'admin_evidence_dto.dart';
import 'admin_prior_case_dto.dart';
import 'admin_reference_dto.dart';
import 'requirement_state_dto.dart';
import 'verification_status.dart';
import 'verification_subject_type.dart';

part 'admin_case_detail_dto.g.dart';

@JsonSerializable()
class AdminCaseDetailDto {
  const AdminCaseDetailDto({
    required this.id,
    required this.subjectType,
    required this.status,
    required this.applicantName,
    required this.ageHours,
    required this.overdue,
    required this.isOwnCase,
    required this.assignedToMe,
    required this.requirements,
    required this.evidence,
    required this.references,
    required this.events,
    required this.previousDecisions,
    required this.canViewEvidence,
    required this.canDecide,
    required this.hasConfirmedReference,
    this.applicantHandle,
    this.subjectLabel,
    this.submittedAt,
    this.slaDueAt,
    this.reviewerId,
    this.reviewerName,
    this.expiresAt,
    this.decisionNotes,
    this.feedback,
    this.moreInfoNote,
    this.applicantMemberSince,
    this.applicantHeadline,
  });

  factory AdminCaseDetailDto.fromJson(Map<String, Object?> json) =>
      _$AdminCaseDetailDtoFromJson(json);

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
  final List<RequirementStateDto> requirements;
  final List<AdminEvidenceDto> evidence;
  final List<AdminReferenceDto> references;
  final List<AdminEventDto> events;
  final List<AdminPriorCaseDto> previousDecisions;
  final String? decisionNotes;
  final String? feedback;
  final String? moreInfoNote;

  /// The caller may open files: they are the assigned reviewer and not the applicant.
  final bool canViewEvidence;

  /// The caller may approve, reject or ask for more information.
  final bool canDecide;
  final String? applicantMemberSince;
  final String? applicantHeadline;

  /// Whether a confirmed reference exists (needed to approve a Verified Creative).
  final bool hasConfirmedReference;

  Map<String, Object?> toJson() => _$AdminCaseDetailDtoToJson(this);
}
