// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'evidence_item_dto.dart';
import 'reference_item_dto.dart';
import 'requirement_state_dto.dart';
import 'timeline_step_dto.dart';
import 'verification_status.dart';
import 'verification_subject_type.dart';

part 'case_view_dto.g.dart';

@JsonSerializable()
class CaseViewDto {
  const CaseViewDto({
    required this.subjectType,
    required this.subjectId,
    required this.status,
    required this.entitled,
    required this.canStart,
    required this.canEdit,
    required this.canSubmit,
    required this.needsInfo,
    required this.slaWorkingDays,
    required this.requirements,
    required this.evidence,
    required this.references,
    required this.timeline,
    this.id,
    this.moreInfoNote,
    this.feedback,
    this.submittedAt,
    this.decidedAt,
    this.expiresAt,
    this.slaDueAt,
  });

  factory CaseViewDto.fromJson(Map<String, Object?> json) =>
      _$CaseViewDtoFromJson(json);

  /// Null until a draft is started.
  final String? id;
  final VerificationSubjectType subjectType;
  final String subjectId;
  final VerificationStatus status;

  /// The member holds the Pro entitlement needed to submit.
  final bool entitled;

  /// The member may start a new application now.
  final bool canStart;

  /// Evidence can be added or removed now.
  final bool canEdit;

  /// Every requirement is met and the case can be submitted.
  final bool canSubmit;

  /// A reviewer asked for more information; add it and submit again.
  final bool needsInfo;
  final String? moreInfoNote;

  /// Feedback from the reviewer after a rejection or revocation.
  final String? feedback;
  final DateTime? submittedAt;
  final DateTime? decidedAt;
  final DateTime? expiresAt;

  /// The reviewer service level, in working days, from platform settings.
  final num slaWorkingDays;
  final DateTime? slaDueAt;
  final List<RequirementStateDto> requirements;
  final List<EvidenceItemDto> evidence;
  final List<ReferenceItemDto> references;
  final List<TimelineStepDto> timeline;

  Map<String, Object?> toJson() => _$CaseViewDtoToJson(this);
}
