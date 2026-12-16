// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'data_quality_check_dto.dart';

part 'data_quality_report_dto.g.dart';

@JsonSerializable()
class DataQualityReportDto {
  const DataQualityReportDto({
    required this.generatedAt,
    required this.checks,
  });
  
  factory DataQualityReportDto.fromJson(Map<String, Object?> json) => _$DataQualityReportDtoFromJson(json);
  
  final DateTime generatedAt;
  final List<DataQualityCheckDto> checks;

  Map<String, Object?> toJson() => _$DataQualityReportDtoToJson(this);
}
