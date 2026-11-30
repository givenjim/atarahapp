// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'ledger_integrity_dto.g.dart';

@JsonSerializable()
class LedgerIntegrityDto {
  const LedgerIntegrityDto({
    required this.paymentsMinor,
    required this.refundsMinor,
    required this.ledgerGrossMinor,
    required this.feeNetMismatches,
    required this.reconciled,
  });

  factory LedgerIntegrityDto.fromJson(Map<String, Object?> json) =>
      _$LedgerIntegrityDtoFromJson(json);

  /// Sum of settled payments, all time, minor units.
  final num paymentsMinor;

  /// Sum of completed refunds, all time.
  final num refundsMinor;

  /// Sum of ledger gross (payments minus refunds).
  final num ledgerGrossMinor;

  /// Ledger rows where platform fee plus net differs from gross.
  final num feeNetMismatches;

  /// Payments minus refunds equals ledger gross and every row splits cleanly.
  final bool reconciled;

  Map<String, Object?> toJson() => _$LedgerIntegrityDtoToJson(this);
}
