// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_summary_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminSummaryDto _$AdminSummaryDtoFromJson(Map<String, dynamic> json) =>
    AdminSummaryDto(
      slaWorkingDays: json['slaWorkingDays'] as num,
      byType: (json['byType'] as List<dynamic>)
          .map((e) => AdminCaseCountDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      expiringSoon: json['expiringSoon'] as num,
    );

Map<String, dynamic> _$AdminSummaryDtoToJson(AdminSummaryDto instance) =>
    <String, dynamic>{
      'slaWorkingDays': instance.slaWorkingDays,
      'byType': instance.byType,
      'expiringSoon': instance.expiringSoon,
    };
