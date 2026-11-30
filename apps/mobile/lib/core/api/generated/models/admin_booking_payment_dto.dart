// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'admin_booking_payment_dto.g.dart';

@JsonSerializable()
class AdminBookingPaymentDto {
  const AdminBookingPaymentDto({
    required this.id,
    required this.status,
    required this.amountMinor,
    required this.refundedMinor,
    required this.platformFeeMinor,
    this.receiptNumber,
  });

  factory AdminBookingPaymentDto.fromJson(Map<String, Object?> json) =>
      _$AdminBookingPaymentDtoFromJson(json);

  final String id;
  final String status;
  final num amountMinor;
  final num refundedMinor;
  final num platformFeeMinor;
  final String? receiptNumber;

  Map<String, Object?> toJson() => _$AdminBookingPaymentDtoToJson(this);
}
