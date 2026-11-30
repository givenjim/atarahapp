// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reconcile_summary_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReconcileSummaryDto _$ReconcileSummaryDtoFromJson(Map<String, dynamic> json) =>
    ReconcileSummaryDto(
      statementRows: json['statementRows'] as num,
      matched: json['matched'] as num,
      mismatched: json['mismatched'] as num,
      unmatched: json['unmatched'] as num,
      duplicates: json['duplicates'] as num,
      missingFromStatement: json['missingFromStatement'] as num,
      statementTotalMinor: json['statementTotalMinor'] as num,
      matchedTotalMinor: json['matchedTotalMinor'] as num,
    );

Map<String, dynamic> _$ReconcileSummaryDtoToJson(
  ReconcileSummaryDto instance,
) => <String, dynamic>{
  'statementRows': instance.statementRows,
  'matched': instance.matched,
  'mismatched': instance.mismatched,
  'unmatched': instance.unmatched,
  'duplicates': instance.duplicates,
  'missingFromStatement': instance.missingFromStatement,
  'statementTotalMinor': instance.statementTotalMinor,
  'matchedTotalMinor': instance.matchedTotalMinor,
};
