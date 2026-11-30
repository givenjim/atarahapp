// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'booking_payment_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BookingPaymentDto _$BookingPaymentDtoFromJson(Map<String, dynamic> json) =>
    BookingPaymentDto(
      paymentId: json['paymentId'] as String,
      amountMinor: json['amountMinor'] as num,
      refundedMinor: json['refundedMinor'] as num,
      currency: json['currency'] as String,
      status: json['status'] as String,
      paidAt: DateTime.parse(json['paidAt'] as String),
      bookingId: json['bookingId'] as String?,
      receiptNumber: json['receiptNumber'] as String?,
      sessionName: json['sessionName'] as String?,
      mentorName: json['mentorName'] as String?,
    );

Map<String, dynamic> _$BookingPaymentDtoToJson(BookingPaymentDto instance) =>
    <String, dynamic>{
      'paymentId': instance.paymentId,
      'bookingId': instance.bookingId,
      'amountMinor': instance.amountMinor,
      'refundedMinor': instance.refundedMinor,
      'currency': instance.currency,
      'status': instance.status,
      'receiptNumber': instance.receiptNumber,
      'paidAt': instance.paidAt.toIso8601String(),
      'sessionName': instance.sessionName,
      'mentorName': instance.mentorName,
    };
