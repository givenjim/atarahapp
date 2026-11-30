// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_booking_payment_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminBookingPaymentDto _$AdminBookingPaymentDtoFromJson(
  Map<String, dynamic> json,
) => AdminBookingPaymentDto(
  id: json['id'] as String,
  status: json['status'] as String,
  amountMinor: json['amountMinor'] as num,
  refundedMinor: json['refundedMinor'] as num,
  platformFeeMinor: json['platformFeeMinor'] as num,
  receiptNumber: json['receiptNumber'] as String?,
);

Map<String, dynamic> _$AdminBookingPaymentDtoToJson(
  AdminBookingPaymentDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'status': instance.status,
  'amountMinor': instance.amountMinor,
  'refundedMinor': instance.refundedMinor,
  'platformFeeMinor': instance.platformFeeMinor,
  'receiptNumber': instance.receiptNumber,
};
