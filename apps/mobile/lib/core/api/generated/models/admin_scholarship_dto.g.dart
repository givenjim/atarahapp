// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_scholarship_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminScholarshipDto _$AdminScholarshipDtoFromJson(Map<String, dynamic> json) =>
    AdminScholarshipDto(
      id: json['id'] as String,
      category: AdminScholarshipDtoCategory.fromJson(
        json['category'] as String,
      ),
      institution: json['institution'] as String,
      statement: json['statement'] as String,
      hasEvidence: json['hasEvidence'] as bool,
      status: AdminScholarshipDtoStatus.fromJson(json['status'] as String),
      createdAt: DateTime.parse(json['createdAt'] as String),
      applicantId: json['applicantId'] as String,
      applicantName: json['applicantName'] as String,
      alreadyEntitled: json['alreadyEntitled'] as bool,
      decisionNote: json['decisionNote'] as String?,
      grantedMonths: json['grantedMonths'] as num?,
      decidedAt: json['decidedAt'] == null
          ? null
          : DateTime.parse(json['decidedAt'] as String),
      applicantEmail: json['applicantEmail'] as String?,
      reviewerId: json['reviewerId'] as String?,
    );

Map<String, dynamic> _$AdminScholarshipDtoToJson(
  AdminScholarshipDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'category': instance.category,
  'institution': instance.institution,
  'statement': instance.statement,
  'hasEvidence': instance.hasEvidence,
  'status': instance.status,
  'decisionNote': instance.decisionNote,
  'grantedMonths': instance.grantedMonths,
  'createdAt': instance.createdAt.toIso8601String(),
  'decidedAt': instance.decidedAt?.toIso8601String(),
  'applicantId': instance.applicantId,
  'applicantName': instance.applicantName,
  'applicantEmail': instance.applicantEmail,
  'reviewerId': instance.reviewerId,
  'alreadyEntitled': instance.alreadyEntitled,
};
