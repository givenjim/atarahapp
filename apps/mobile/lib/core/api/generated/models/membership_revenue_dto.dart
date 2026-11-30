// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'finance_day_dto.dart';

part 'membership_revenue_dto.g.dart';

@JsonSerializable()
class MembershipRevenueDto {
  const MembershipRevenueDto({
    required this.from,
    required this.to,
    required this.grossMinor,
    required this.refundedMinor,
    required this.payments,
    required this.days,
  });

  factory MembershipRevenueDto.fromJson(Map<String, Object?> json) =>
      _$MembershipRevenueDtoFromJson(json);

  final String from;
  final String to;
  final num grossMinor;
  final num refundedMinor;
  final num payments;
  final List<FinanceDayDto> days;

  Map<String, Object?> toJson() => _$MembershipRevenueDtoToJson(this);
}
