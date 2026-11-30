// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_booking_refund_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminBookingRefundDto _$AdminBookingRefundDtoFromJson(
  Map<String, dynamic> json,
) => AdminBookingRefundDto(
  id: json['id'] as String,
  amountMinor: json['amountMinor'] as num,
  status: json['status'] as String,
  reason: json['reason'] as String,
  createdAt: DateTime.parse(json['createdAt'] as String),
);

Map<String, dynamic> _$AdminBookingRefundDtoToJson(
  AdminBookingRefundDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'amountMinor': instance.amountMinor,
  'status': instance.status,
  'reason': instance.reason,
  'createdAt': instance.createdAt.toIso8601String(),
};
