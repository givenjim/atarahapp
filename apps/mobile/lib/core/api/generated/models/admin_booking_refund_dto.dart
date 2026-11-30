// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'admin_booking_refund_dto.g.dart';

@JsonSerializable()
class AdminBookingRefundDto {
  const AdminBookingRefundDto({
    required this.id,
    required this.amountMinor,
    required this.status,
    required this.reason,
    required this.createdAt,
  });

  factory AdminBookingRefundDto.fromJson(Map<String, Object?> json) =>
      _$AdminBookingRefundDtoFromJson(json);

  final String id;
  final num amountMinor;
  final String status;
  final String reason;
  final DateTime createdAt;

  Map<String, Object?> toJson() => _$AdminBookingRefundDtoToJson(this);
}
