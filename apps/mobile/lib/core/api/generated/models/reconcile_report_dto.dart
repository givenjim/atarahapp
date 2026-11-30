// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'reconcile_line_dto.dart';
import 'reconcile_missing_dto.dart';
import 'reconcile_rejected_dto.dart';
import 'reconcile_summary_dto.dart';

part 'reconcile_report_dto.g.dart';

@JsonSerializable()
class ReconcileReportDto {
  const ReconcileReportDto({
    required this.summary,
    required this.lines,
    required this.missing,
    required this.rejected,
    required this.changedAnything,
  });

  factory ReconcileReportDto.fromJson(Map<String, Object?> json) =>
      _$ReconcileReportDtoFromJson(json);

  final ReconcileSummaryDto summary;
  final List<ReconcileLineDto> lines;

  /// Settled payments in the statement period that the statement does not list.
  final List<ReconcileMissingDto> missing;

  /// Statement lines that could not be read.
  final List<ReconcileRejectedDto> rejected;

  /// Always false: reconciliation reports and never changes a payment.
  final bool changedAnything;

  Map<String, Object?> toJson() => _$ReconcileReportDtoToJson(this);
}
