// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'finance_day_dto.g.dart';

@JsonSerializable()
class FinanceDayDto {
  const FinanceDayDto({
    required this.day,
    required this.payments,
    required this.grossMinor,
    required this.refundedMinor,
  });

  factory FinanceDayDto.fromJson(Map<String, Object?> json) =>
      _$FinanceDayDtoFromJson(json);

  /// Nairobi calendar day, YYYY-MM-DD.
  final String day;
  final num payments;
  final num grossMinor;
  final num refundedMinor;

  Map<String, Object?> toJson() => _$FinanceDayDtoToJson(this);
}
