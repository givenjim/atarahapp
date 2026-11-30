// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'finance_purpose_totals_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FinancePurposeTotalsDto _$FinancePurposeTotalsDtoFromJson(
  Map<String, dynamic> json,
) => FinancePurposeTotalsDto(
  purpose: FinancePurposeTotalsDtoPurpose.fromJson(json['purpose'] as String),
  payments: json['payments'] as num,
  grossMinor: json['grossMinor'] as num,
  refundedMinor: json['refundedMinor'] as num,
  platformFeeMinor: json['platformFeeMinor'] as num,
  netMinor: json['netMinor'] as num,
);

Map<String, dynamic> _$FinancePurposeTotalsDtoToJson(
  FinancePurposeTotalsDto instance,
) => <String, dynamic>{
  'purpose': instance.purpose,
  'payments': instance.payments,
  'grossMinor': instance.grossMinor,
  'refundedMinor': instance.refundedMinor,
  'platformFeeMinor': instance.platformFeeMinor,
  'netMinor': instance.netMinor,
};
