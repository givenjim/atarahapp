// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'finance_summary_dto.dart';

part 'get_api_v1_admin_finance_summary_response.g.dart';

@JsonSerializable()
class GetApiV1AdminFinanceSummaryResponse {
  const GetApiV1AdminFinanceSummaryResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminFinanceSummaryResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminFinanceSummaryResponseFromJson(json);
  
  final FinanceSummaryDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminFinanceSummaryResponseToJson(this);
}
