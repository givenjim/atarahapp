// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_case_detail_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCaseDetailDto _$AdminCaseDetailDtoFromJson(Map<String, dynamic> json) =>
    AdminCaseDetailDto(
      id: json['id'] as String,
      subjectType: VerificationSubjectType.fromJson(
        json['subjectType'] as String,
      ),
      status: VerificationStatus.fromJson(json['status'] as String),
      applicantName: json['applicantName'] as String,
      ageHours: json['ageHours'] as num,
      overdue: json['overdue'] as bool,
      isOwnCase: json['isOwnCase'] as bool,
      assignedToMe: json['assignedToMe'] as bool,
      requirements: (json['requirements'] as List<dynamic>)
          .map((e) => RequirementStateDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      evidence: (json['evidence'] as List<dynamic>)
          .map((e) => AdminEvidenceDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      references: (json['references'] as List<dynamic>)
          .map((e) => AdminReferenceDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      events: (json['events'] as List<dynamic>)
          .map((e) => AdminEventDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      previousDecisions: (json['previousDecisions'] as List<dynamic>)
          .map((e) => AdminPriorCaseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      canViewEvidence: json['canViewEvidence'] as bool,
      canDecide: json['canDecide'] as bool,
      hasConfirmedReference: json['hasConfirmedReference'] as bool,
      applicantHandle: json['applicantHandle'] as String?,
      subjectLabel: json['subjectLabel'] as String?,
      submittedAt: json['submittedAt'] == null
          ? null
          : DateTime.parse(json['submittedAt'] as String),
      slaDueAt: json['slaDueAt'] == null
          ? null
          : DateTime.parse(json['slaDueAt'] as String),
      reviewerId: json['reviewerId'] as String?,
      reviewerName: json['reviewerName'] as String?,
      expiresAt: json['expiresAt'] == null
          ? null
          : DateTime.parse(json['expiresAt'] as String),
      decisionNotes: json['decisionNotes'] as String?,
      feedback: json['feedback'] as String?,
      moreInfoNote: json['moreInfoNote'] as String?,
      applicantMemberSince: json['applicantMemberSince'] as String?,
      applicantHeadline: json['applicantHeadline'] as String?,
    );

Map<String, dynamic> _$AdminCaseDetailDtoToJson(AdminCaseDetailDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'subjectType': instance.subjectType,
      'status': instance.status,
      'applicantName': instance.applicantName,
      'applicantHandle': instance.applicantHandle,
      'subjectLabel': instance.subjectLabel,
      'submittedAt': instance.submittedAt?.toIso8601String(),
      'ageHours': instance.ageHours,
      'slaDueAt': instance.slaDueAt?.toIso8601String(),
      'overdue': instance.overdue,
      'reviewerId': instance.reviewerId,
      'reviewerName': instance.reviewerName,
      'isOwnCase': instance.isOwnCase,
      'assignedToMe': instance.assignedToMe,
      'expiresAt': instance.expiresAt?.toIso8601String(),
      'requirements': instance.requirements,
      'evidence': instance.evidence,
      'references': instance.references,
      'events': instance.events,
      'previousDecisions': instance.previousDecisions,
      'decisionNotes': instance.decisionNotes,
      'feedback': instance.feedback,
      'moreInfoNote': instance.moreInfoNote,
      'canViewEvidence': instance.canViewEvidence,
      'canDecide': instance.canDecide,
      'applicantMemberSince': instance.applicantMemberSince,
      'applicantHeadline': instance.applicantHeadline,
      'hasConfirmedReference': instance.hasConfirmedReference,
    };
