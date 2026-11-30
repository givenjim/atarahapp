// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'scholarship_application_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ScholarshipApplicationDto _$ScholarshipApplicationDtoFromJson(
  Map<String, dynamic> json,
) => ScholarshipApplicationDto(
  id: json['id'] as String,
  category: ScholarshipApplicationDtoCategory.fromJson(
    json['category'] as String,
  ),
  institution: json['institution'] as String,
  statement: json['statement'] as String,
  hasEvidence: json['hasEvidence'] as bool,
  status: ScholarshipApplicationDtoStatus.fromJson(json['status'] as String),
  createdAt: DateTime.parse(json['createdAt'] as String),
  decisionNote: json['decisionNote'] as String?,
  grantedMonths: json['grantedMonths'] as num?,
  decidedAt: json['decidedAt'] == null
      ? null
      : DateTime.parse(json['decidedAt'] as String),
);

Map<String, dynamic> _$ScholarshipApplicationDtoToJson(
  ScholarshipApplicationDto instance,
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
};
