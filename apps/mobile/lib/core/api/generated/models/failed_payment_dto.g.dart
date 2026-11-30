// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'failed_payment_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FailedPaymentDto _$FailedPaymentDtoFromJson(Map<String, dynamic> json) =>
    FailedPaymentDto(
      id: json['id'] as String,
      kind: FailedPaymentDtoKind.fromJson(json['kind'] as String),
      status: json['status'] as String,
      purpose: json['purpose'] as String,
      amountMinor: json['amountMinor'] as num,
      currency: json['currency'] as String,
      payerId: json['payerId'] as String,
      payerName: json['payerName'] as String,
      queryAttempts: json['queryAttempts'] as num,
      createdAt: DateTime.parse(json['createdAt'] as String),
      failureCode: json['failureCode'] as String?,
      failureReason: json['failureReason'] as String?,
      expiresAt: json['expiresAt'] == null
          ? null
          : DateTime.parse(json['expiresAt'] as String),
    );

Map<String, dynamic> _$FailedPaymentDtoToJson(FailedPaymentDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'kind': instance.kind,
      'status': instance.status,
      'purpose': instance.purpose,
      'amountMinor': instance.amountMinor,
      'currency': instance.currency,
      'failureCode': instance.failureCode,
      'failureReason': instance.failureReason,
      'payerId': instance.payerId,
      'payerName': instance.payerName,
      'queryAttempts': instance.queryAttempts,
      'createdAt': instance.createdAt.toIso8601String(),
      'expiresAt': instance.expiresAt?.toIso8601String(),
    };
