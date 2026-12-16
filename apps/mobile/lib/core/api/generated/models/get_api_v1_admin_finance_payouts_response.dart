// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'payout_report_dto.dart';

part 'get_api_v1_admin_finance_payouts_response.g.dart';

@JsonSerializable()
class GetApiV1AdminFinancePayoutsResponse {
  const GetApiV1AdminFinancePayoutsResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminFinancePayoutsResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminFinancePayoutsResponseFromJson(json);
  
  final PayoutReportDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminFinancePayoutsResponseToJson(this);
}
