// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reconcile_missing_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReconcileMissingDto _$ReconcileMissingDtoFromJson(Map<String, dynamic> json) =>
    ReconcileMissingDto(
      paymentId: json['paymentId'] as String,
      amountMinor: json['amountMinor'] as num,
      receiptNumber: json['receiptNumber'] as String?,
      day: json['day'] as String?,
    );

Map<String, dynamic> _$ReconcileMissingDtoToJson(
  ReconcileMissingDto instance,
) => <String, dynamic>{
  'paymentId': instance.paymentId,
  'receiptNumber': instance.receiptNumber,
  'amountMinor': instance.amountMinor,
  'day': instance.day,
};
