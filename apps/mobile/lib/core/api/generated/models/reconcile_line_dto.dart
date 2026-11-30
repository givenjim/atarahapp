// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'reconcile_line_dto_outcome.dart';

part 'reconcile_line_dto.g.dart';

@JsonSerializable()
class ReconcileLineDto {
  const ReconcileLineDto({
    required this.line,
    required this.reference,
    required this.statementAmountMinor,
    required this.statementDay,
    required this.outcome,
    required this.issues,
    this.paymentId,
    this.paymentAmountMinor,
    this.paymentStatus,
  });

  factory ReconcileLineDto.fromJson(Map<String, Object?> json) =>
      _$ReconcileLineDtoFromJson(json);

  final num line;
  final String reference;
  final num statementAmountMinor;
  final String statementDay;
  final ReconcileLineDtoOutcome outcome;
  final String? paymentId;
  final num? paymentAmountMinor;
  final String? paymentStatus;
  final List<String> issues;

  Map<String, Object?> toJson() => _$ReconcileLineDtoToJson(this);
}
