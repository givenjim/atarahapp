// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_case_count_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCaseCountDto _$AdminCaseCountDtoFromJson(Map<String, dynamic> json) =>
    AdminCaseCountDto(
      subjectType: VerificationSubjectType.fromJson(
        json['subjectType'] as String,
      ),
      waiting: json['waiting'] as num,
      underReview: json['underReview'] as num,
      overdue: json['overdue'] as num,
      oldestHours: json['oldestHours'] as num?,
    );

Map<String, dynamic> _$AdminCaseCountDtoToJson(AdminCaseCountDto instance) =>
    <String, dynamic>{
      'subjectType': instance.subjectType,
      'waiting': instance.waiting,
      'underReview': instance.underReview,
      'overdue': instance.overdue,
      'oldestHours': instance.oldestHours,
    };
