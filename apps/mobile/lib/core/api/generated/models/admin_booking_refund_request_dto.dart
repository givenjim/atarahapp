// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'admin_booking_refund_request_dto.g.dart';

@JsonSerializable()
class AdminBookingRefundRequestDto {
  const AdminBookingRefundRequestDto({
    required this.reason,
    this.amountMinor,
  });
  
  factory AdminBookingRefundRequestDto.fromJson(Map<String, Object?> json) => _$AdminBookingRefundRequestDtoFromJson(json);
  
  /// Minor units. Omit to refund everything still refundable.
  final num? amountMinor;
  final String reason;

  Map<String, Object?> toJson() => _$AdminBookingRefundRequestDtoToJson(this);
}
