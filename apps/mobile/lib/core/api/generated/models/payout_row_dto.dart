// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'payout_row_dto.g.dart';

@JsonSerializable()
class PayoutRowDto {
  const PayoutRowDto({
    required this.mentorUserId,
    required this.mentorName,
    required this.currency,
    required this.sessions,
    required this.grossMinor,
    required this.refundedMinor,
    required this.platformFeeMinor,
    required this.pendingRefundMinor,
    required this.netMinor,
    this.mentorEmail,
  });

  factory PayoutRowDto.fromJson(Map<String, Object?> json) =>
      _$PayoutRowDtoFromJson(json);

  final String mentorUserId;
  final String mentorName;
  final String? mentorEmail;
  final String currency;
  final num sessions;

  /// Gross received, minor units.
  final num grossMinor;

  /// Refunded, minor units.
  final num refundedMinor;

  /// Platform fee kept (net of refunds), minor units.
  final num platformFeeMinor;

  /// Refunds awaiting payout by finance, held back from the net.
  final num pendingRefundMinor;

  /// Owed to the mentor (ledger net less pending refunds), minor units.
  final num netMinor;

  Map<String, Object?> toJson() => _$PayoutRowDtoToJson(this);
}
