// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'reconcile_report_dto.dart';

part 'post_api_v1_admin_finance_reconciliation_response.g.dart';

@JsonSerializable()
class PostApiV1AdminFinanceReconciliationResponse {
  const PostApiV1AdminFinanceReconciliationResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1AdminFinanceReconciliationResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1AdminFinanceReconciliationResponseFromJson(json);

  final ReconcileReportDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1AdminFinanceReconciliationResponseToJson(this);
}
