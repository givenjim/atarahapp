// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_case_row_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCaseRowDto _$AdminCaseRowDtoFromJson(Map<String, dynamic> json) =>
    AdminCaseRowDto(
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
    );

Map<String, dynamic> _$AdminCaseRowDtoToJson(AdminCaseRowDto instance) =>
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
    };
