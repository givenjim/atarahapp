// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'reconcile_summary_dto.g.dart';

@JsonSerializable()
class ReconcileSummaryDto {
  const ReconcileSummaryDto({
    required this.statementRows,
    required this.matched,
    required this.mismatched,
    required this.unmatched,
    required this.duplicates,
    required this.missingFromStatement,
    required this.statementTotalMinor,
    required this.matchedTotalMinor,
  });

  factory ReconcileSummaryDto.fromJson(Map<String, Object?> json) =>
      _$ReconcileSummaryDtoFromJson(json);

  final num statementRows;
  final num matched;
  final num mismatched;
  final num unmatched;
  final num duplicates;
  final num missingFromStatement;
  final num statementTotalMinor;
  final num matchedTotalMinor;

  Map<String, Object?> toJson() => _$ReconcileSummaryDtoToJson(this);
}
