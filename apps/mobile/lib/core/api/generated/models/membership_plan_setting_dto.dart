// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'membership_plan_setting_dto.g.dart';

@JsonSerializable()
class MembershipPlanSettingDto {
  const MembershipPlanSettingDto({
    required this.priceSettingKey,
    required this.priceMinor,
    required this.currency,
    required this.priceLabel,
    required this.graceDays,
    required this.reminderDays,
    required this.scholarshipMonths,
  });

  factory MembershipPlanSettingDto.fromJson(Map<String, Object?> json) =>
      _$MembershipPlanSettingDtoFromJson(json);

  final String priceSettingKey;
  final num priceMinor;
  final String currency;
  final String priceLabel;
  final num graceDays;
  final num reminderDays;
  final num scholarshipMonths;

  Map<String, Object?> toJson() => _$MembershipPlanSettingDtoToJson(this);
}
