// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_finance_reconciliation_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminFinanceReconciliationResponse
_$PostApiV1AdminFinanceReconciliationResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminFinanceReconciliationResponse(
  data: ReconcileReportDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminFinanceReconciliationResponseToJson(
  PostApiV1AdminFinanceReconciliationResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
