// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'finance_purpose_totals_dto.dart';
import 'ledger_integrity_dto.dart';

part 'finance_summary_dto.g.dart';

@JsonSerializable()
class FinanceSummaryDto {
  const FinanceSummaryDto({
    required this.from,
    required this.to,
    required this.byPurpose,
    required this.paymentsByStatus,
    required this.failedQueue,
    required this.pendingRefunds,
    required this.integrity,
  });

  factory FinanceSummaryDto.fromJson(Map<String, Object?> json) =>
      _$FinanceSummaryDtoFromJson(json);

  final String from;
  final String to;
  final List<FinancePurposeTotalsDto> byPurpose;

  /// Payments in the range by status.
  final Map<String, num> paymentsByStatus;

  /// Failed, cancelled and stuck payments waiting to be looked at.
  final num failedQueue;

  /// Manual refunds waiting for finance to pay out.
  final num pendingRefunds;
  final LedgerIntegrityDto integrity;

  Map<String, Object?> toJson() => _$FinanceSummaryDtoToJson(this);
}
