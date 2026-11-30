// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_prior_case_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminPriorCaseDto _$AdminPriorCaseDtoFromJson(Map<String, dynamic> json) =>
    AdminPriorCaseDto(
      id: json['id'] as String,
      subjectType: VerificationSubjectType.fromJson(
        json['subjectType'] as String,
      ),
      status: VerificationStatus.fromJson(json['status'] as String),
      decidedAt: json['decidedAt'] == null
          ? null
          : DateTime.parse(json['decidedAt'] as String),
      feedback: json['feedback'] as String?,
    );

Map<String, dynamic> _$AdminPriorCaseDtoToJson(AdminPriorCaseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'subjectType': instance.subjectType,
      'status': instance.status,
      'decidedAt': instance.decidedAt?.toIso8601String(),
      'feedback': instance.feedback,
    };
