// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_sla_type_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminSlaTypeDto _$AdminSlaTypeDtoFromJson(Map<String, dynamic> json) =>
    AdminSlaTypeDto(
      subjectType: VerificationSubjectType.fromJson(
        json['subjectType'] as String,
      ),
      open: json['open'] as num,
      overdue: json['overdue'] as num,
      ageUnder24h: json['ageUnder24h'] as num,
      age1to3d: json['age1to3d'] as num,
      ageOver3d: json['ageOver3d'] as num,
      approved30d: json['approved30d'] as num,
      rejected30d: json['rejected30d'] as num,
      decided7d: json['decided7d'] as num,
      medianHoursToDecision30d: json['medianHoursToDecision30d'] as num?,
    );

Map<String, dynamic> _$AdminSlaTypeDtoToJson(AdminSlaTypeDto instance) =>
    <String, dynamic>{
      'subjectType': instance.subjectType,
      'open': instance.open,
      'overdue': instance.overdue,
      'ageUnder24h': instance.ageUnder24h,
      'age1to3d': instance.age1to3d,
      'ageOver3d': instance.ageOver3d,
      'approved30d': instance.approved30d,
      'rejected30d': instance.rejected30d,
      'decided7d': instance.decided7d,
      'medianHoursToDecision30d': instance.medianHoursToDecision30d,
    };
