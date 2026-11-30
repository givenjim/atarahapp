// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reconcile_report_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReconcileReportDto _$ReconcileReportDtoFromJson(Map<String, dynamic> json) =>
    ReconcileReportDto(
      summary: ReconcileSummaryDto.fromJson(
        json['summary'] as Map<String, dynamic>,
      ),
      lines: (json['lines'] as List<dynamic>)
          .map((e) => ReconcileLineDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      missing: (json['missing'] as List<dynamic>)
          .map((e) => ReconcileMissingDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      rejected: (json['rejected'] as List<dynamic>)
          .map((e) => ReconcileRejectedDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      changedAnything: json['changedAnything'] as bool,
    );

Map<String, dynamic> _$ReconcileReportDtoToJson(ReconcileReportDto instance) =>
    <String, dynamic>{
      'summary': instance.summary,
      'lines': instance.lines,
      'missing': instance.missing,
      'rejected': instance.rejected,
      'changedAnything': instance.changedAnything,
    };
