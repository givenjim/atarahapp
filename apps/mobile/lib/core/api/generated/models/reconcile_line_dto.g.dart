// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reconcile_line_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReconcileLineDto _$ReconcileLineDtoFromJson(Map<String, dynamic> json) =>
    ReconcileLineDto(
      line: json['line'] as num,
      reference: json['reference'] as String,
      statementAmountMinor: json['statementAmountMinor'] as num,
      statementDay: json['statementDay'] as String,
      outcome: ReconcileLineDtoOutcome.fromJson(json['outcome'] as String),
      issues: (json['issues'] as List<dynamic>)
          .map((e) => e as String)
          .toList(),
      paymentId: json['paymentId'] as String?,
      paymentAmountMinor: json['paymentAmountMinor'] as num?,
      paymentStatus: json['paymentStatus'] as String?,
    );

Map<String, dynamic> _$ReconcileLineDtoToJson(ReconcileLineDto instance) =>
    <String, dynamic>{
      'line': instance.line,
      'reference': instance.reference,
      'statementAmountMinor': instance.statementAmountMinor,
      'statementDay': instance.statementDay,
      'outcome': instance.outcome,
      'paymentId': instance.paymentId,
      'paymentAmountMinor': instance.paymentAmountMinor,
      'paymentStatus': instance.paymentStatus,
      'issues': instance.issues,
    };
