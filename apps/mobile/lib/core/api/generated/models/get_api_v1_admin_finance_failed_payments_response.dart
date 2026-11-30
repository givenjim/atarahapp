// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'failed_payment_dto.dart';

part 'get_api_v1_admin_finance_failed_payments_response.g.dart';

@JsonSerializable()
class GetApiV1AdminFinanceFailedPaymentsResponse {
  const GetApiV1AdminFinanceFailedPaymentsResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1AdminFinanceFailedPaymentsResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1AdminFinanceFailedPaymentsResponseFromJson(json);

  final List<FailedPaymentDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1AdminFinanceFailedPaymentsResponseToJson(this);
}
