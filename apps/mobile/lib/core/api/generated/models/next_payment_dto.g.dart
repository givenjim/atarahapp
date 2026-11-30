// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'next_payment_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

NextPaymentDto _$NextPaymentDtoFromJson(Map<String, dynamic> json) =>
    NextPaymentDto(
      amountLabel: json['amountLabel'] as String,
      dueAt: DateTime.parse(json['dueAt'] as String),
    );

Map<String, dynamic> _$NextPaymentDtoToJson(NextPaymentDto instance) =>
    <String, dynamic>{
      'amountLabel': instance.amountLabel,
      'dueAt': instance.dueAt.toIso8601String(),
    };
