// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'finance_day_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FinanceDayDto _$FinanceDayDtoFromJson(Map<String, dynamic> json) =>
    FinanceDayDto(
      day: json['day'] as String,
      payments: json['payments'] as num,
      grossMinor: json['grossMinor'] as num,
      refundedMinor: json['refundedMinor'] as num,
    );

Map<String, dynamic> _$FinanceDayDtoToJson(FinanceDayDto instance) =>
    <String, dynamic>{
      'day': instance.day,
      'payments': instance.payments,
      'grossMinor': instance.grossMinor,
      'refundedMinor': instance.refundedMinor,
    };
