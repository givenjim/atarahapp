// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'membership_plan_setting_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MembershipPlanSettingDto _$MembershipPlanSettingDtoFromJson(
  Map<String, dynamic> json,
) => MembershipPlanSettingDto(
  priceSettingKey: json['priceSettingKey'] as String,
  priceMinor: json['priceMinor'] as num,
  currency: json['currency'] as String,
  priceLabel: json['priceLabel'] as String,
  graceDays: json['graceDays'] as num,
  reminderDays: json['reminderDays'] as num,
  scholarshipMonths: json['scholarshipMonths'] as num,
);

Map<String, dynamic> _$MembershipPlanSettingDtoToJson(
  MembershipPlanSettingDto instance,
) => <String, dynamic>{
  'priceSettingKey': instance.priceSettingKey,
  'priceMinor': instance.priceMinor,
  'currency': instance.currency,
  'priceLabel': instance.priceLabel,
  'graceDays': instance.graceDays,
  'reminderDays': instance.reminderDays,
  'scholarshipMonths': instance.scholarshipMonths,
};
