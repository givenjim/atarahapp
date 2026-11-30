// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'case_view_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CaseViewDto _$CaseViewDtoFromJson(Map<String, dynamic> json) => CaseViewDto(
  subjectType: VerificationSubjectType.fromJson(json['subjectType'] as String),
  subjectId: json['subjectId'] as String,
  status: VerificationStatus.fromJson(json['status'] as String),
  entitled: json['entitled'] as bool,
  canStart: json['canStart'] as bool,
  canEdit: json['canEdit'] as bool,
  canSubmit: json['canSubmit'] as bool,
  needsInfo: json['needsInfo'] as bool,
  slaWorkingDays: json['slaWorkingDays'] as num,
  requirements: (json['requirements'] as List<dynamic>)
      .map((e) => RequirementStateDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  evidence: (json['evidence'] as List<dynamic>)
      .map((e) => EvidenceItemDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  references: (json['references'] as List<dynamic>)
      .map((e) => ReferenceItemDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  timeline: (json['timeline'] as List<dynamic>)
      .map((e) => TimelineStepDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  id: json['id'] as String?,
  moreInfoNote: json['moreInfoNote'] as String?,
  feedback: json['feedback'] as String?,
  submittedAt: json['submittedAt'] == null
      ? null
      : DateTime.parse(json['submittedAt'] as String),
  decidedAt: json['decidedAt'] == null
      ? null
      : DateTime.parse(json['decidedAt'] as String),
  expiresAt: json['expiresAt'] == null
      ? null
      : DateTime.parse(json['expiresAt'] as String),
  slaDueAt: json['slaDueAt'] == null
      ? null
      : DateTime.parse(json['slaDueAt'] as String),
);

Map<String, dynamic> _$CaseViewDtoToJson(CaseViewDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'subjectType': instance.subjectType,
      'subjectId': instance.subjectId,
      'status': instance.status,
      'entitled': instance.entitled,
      'canStart': instance.canStart,
      'canEdit': instance.canEdit,
      'canSubmit': instance.canSubmit,
      'needsInfo': instance.needsInfo,
      'moreInfoNote': instance.moreInfoNote,
      'feedback': instance.feedback,
      'submittedAt': instance.submittedAt?.toIso8601String(),
      'decidedAt': instance.decidedAt?.toIso8601String(),
      'expiresAt': instance.expiresAt?.toIso8601String(),
      'slaWorkingDays': instance.slaWorkingDays,
      'slaDueAt': instance.slaDueAt?.toIso8601String(),
      'requirements': instance.requirements,
      'evidence': instance.evidence,
      'references': instance.references,
      'timeline': instance.timeline,
    };
