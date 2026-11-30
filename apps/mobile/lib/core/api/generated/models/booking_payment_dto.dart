// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'booking_payment_dto.g.dart';

@JsonSerializable()
class BookingPaymentDto {
  const BookingPaymentDto({
    required this.paymentId,
    required this.amountMinor,
    required this.refundedMinor,
    required this.currency,
    required this.status,
    required this.paidAt,
    this.bookingId,
    this.receiptNumber,
    this.sessionName,
    this.mentorName,
  });

  factory BookingPaymentDto.fromJson(Map<String, Object?> json) =>
      _$BookingPaymentDtoFromJson(json);

  final String paymentId;
  final String? bookingId;
  final num amountMinor;
  final num refundedMinor;
  final String currency;
  final String status;
  final String? receiptNumber;
  final DateTime paidAt;
  final String? sessionName;
  final String? mentorName;

  Map<String, Object?> toJson() => _$BookingPaymentDtoToJson(this);
}
