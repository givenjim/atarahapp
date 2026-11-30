// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'last_payment_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LastPaymentDto _$LastPaymentDtoFromJson(Map<String, dynamic> json) =>
    LastPaymentDto(
      amountLabel: json['amountLabel'] as String,
      paidAt: DateTime.parse(json['paidAt'] as String),
    );

Map<String, dynamic> _$LastPaymentDtoToJson(LastPaymentDto instance) =>
    <String, dynamic>{
      'amountLabel': instance.amountLabel,
      'paidAt': instance.paidAt.toIso8601String(),
    };
