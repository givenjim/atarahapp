// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'scholarship_state_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ScholarshipStateDto _$ScholarshipStateDtoFromJson(Map<String, dynamic> json) =>
    ScholarshipStateDto(
      status: ScholarshipStateDtoStatus.fromJson(json['status'] as String),
      canApply: json['canApply'] as bool,
      criteria: json['criteria'] as String,
      applicationId: json['applicationId'] as String?,
      decisionNote: json['decisionNote'] as String?,
    );

Map<String, dynamic> _$ScholarshipStateDtoToJson(
  ScholarshipStateDto instance,
) => <String, dynamic>{
  'status': instance.status,
  'canApply': instance.canApply,
  'applicationId': instance.applicationId,
  'decisionNote': instance.decisionNote,
  'criteria': instance.criteria,
};
