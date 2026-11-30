// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_sla_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminSlaDto _$AdminSlaDtoFromJson(Map<String, dynamic> json) => AdminSlaDto(
  slaWorkingDays: json['slaWorkingDays'] as num,
  byType: (json['byType'] as List<dynamic>)
      .map((e) => AdminSlaTypeDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  totalOpen: json['totalOpen'] as num,
  totalOverdue: json['totalOverdue'] as num,
  totalDecided30d: json['totalDecided30d'] as num,
);

Map<String, dynamic> _$AdminSlaDtoToJson(AdminSlaDto instance) =>
    <String, dynamic>{
      'slaWorkingDays': instance.slaWorkingDays,
      'byType': instance.byType,
      'totalOpen': instance.totalOpen,
      'totalOverdue': instance.totalOverdue,
      'totalDecided30d': instance.totalDecided30d,
    };
