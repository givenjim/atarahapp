// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'payout_row_dto.dart';

part 'payout_report_dto.g.dart';

@JsonSerializable()
class PayoutReportDto {
  const PayoutReportDto({
    required this.from,
    required this.to,
    required this.rows,
  });

  factory PayoutReportDto.fromJson(Map<String, Object?> json) =>
      _$PayoutReportDtoFromJson(json);

  final DateTime from;
  final DateTime to;
  final List<PayoutRowDto> rows;

  Map<String, Object?> toJson() => _$PayoutReportDtoToJson(this);
}
