// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'finance_purpose_totals_dto_purpose.dart';

part 'finance_purpose_totals_dto.g.dart';

@JsonSerializable()
class FinancePurposeTotalsDto {
  const FinancePurposeTotalsDto({
    required this.purpose,
    required this.payments,
    required this.grossMinor,
    required this.refundedMinor,
    required this.platformFeeMinor,
    required this.netMinor,
  });

  factory FinancePurposeTotalsDto.fromJson(Map<String, Object?> json) =>
      _$FinancePurposeTotalsDtoFromJson(json);

  final FinancePurposeTotalsDtoPurpose purpose;
  final num payments;

  /// Gross collected, minor units.
  final num grossMinor;

  /// Refunded, minor units (positive).
  final num refundedMinor;
  final num platformFeeMinor;

  /// Net to payees (mentors) or the platform, after refunds.
  final num netMinor;

  Map<String, Object?> toJson() => _$FinancePurposeTotalsDtoToJson(this);
}
