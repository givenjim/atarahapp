// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'reconcile_missing_dto.g.dart';

@JsonSerializable()
class ReconcileMissingDto {
  const ReconcileMissingDto({
    required this.paymentId,
    required this.amountMinor,
    this.receiptNumber,
    this.day,
  });

  factory ReconcileMissingDto.fromJson(Map<String, Object?> json) =>
      _$ReconcileMissingDtoFromJson(json);

  final String paymentId;
  final String? receiptNumber;
  final num amountMinor;
  final String? day;

  Map<String, Object?> toJson() => _$ReconcileMissingDtoToJson(this);
}
