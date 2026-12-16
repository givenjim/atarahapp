// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'data_quality_report_dto.dart';

part 'get_api_v1_admin_economy_data_quality_response.g.dart';

@JsonSerializable()
class GetApiV1AdminEconomyDataQualityResponse {
  const GetApiV1AdminEconomyDataQualityResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminEconomyDataQualityResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminEconomyDataQualityResponseFromJson(json);
  
  final DataQualityReportDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminEconomyDataQualityResponseToJson(this);
}
