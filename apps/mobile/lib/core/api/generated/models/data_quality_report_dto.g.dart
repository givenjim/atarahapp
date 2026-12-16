// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'data_quality_report_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DataQualityReportDto _$DataQualityReportDtoFromJson(
  Map<String, dynamic> json,
) => DataQualityReportDto(
  generatedAt: DateTime.parse(json['generatedAt'] as String),
  checks: (json['checks'] as List<dynamic>)
      .map((e) => DataQualityCheckDto.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$DataQualityReportDtoToJson(
  DataQualityReportDto instance,
) => <String, dynamic>{
  'generatedAt': instance.generatedAt.toIso8601String(),
  'checks': instance.checks,
};
