// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'membership_revenue_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MembershipRevenueDto _$MembershipRevenueDtoFromJson(
  Map<String, dynamic> json,
) => MembershipRevenueDto(
  from: json['from'] as String,
  to: json['to'] as String,
  grossMinor: json['grossMinor'] as num,
  refundedMinor: json['refundedMinor'] as num,
  payments: json['payments'] as num,
  days: (json['days'] as List<dynamic>)
      .map((e) => FinanceDayDto.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$MembershipRevenueDtoToJson(
  MembershipRevenueDto instance,
) => <String, dynamic>{
  'from': instance.from,
  'to': instance.to,
  'grossMinor': instance.grossMinor,
  'refundedMinor': instance.refundedMinor,
  'payments': instance.payments,
  'days': instance.days,
};
