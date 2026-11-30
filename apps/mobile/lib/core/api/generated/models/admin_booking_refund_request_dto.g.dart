// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_booking_refund_request_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminBookingRefundRequestDto _$AdminBookingRefundRequestDtoFromJson(
  Map<String, dynamic> json,
) => AdminBookingRefundRequestDto(
  reason: json['reason'] as String,
  amountMinor: json['amountMinor'] as num?,
);

Map<String, dynamic> _$AdminBookingRefundRequestDtoToJson(
  AdminBookingRefundRequestDto instance,
) => <String, dynamic>{
  'amountMinor': instance.amountMinor,
  'reason': instance.reason,
};
