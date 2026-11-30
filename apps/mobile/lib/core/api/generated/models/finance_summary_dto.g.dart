// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'finance_summary_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FinanceSummaryDto _$FinanceSummaryDtoFromJson(Map<String, dynamic> json) =>
    FinanceSummaryDto(
      from: json['from'] as String,
      to: json['to'] as String,
      byPurpose: (json['byPurpose'] as List<dynamic>)
          .map(
            (e) => FinancePurposeTotalsDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
      paymentsByStatus: Map<String, num>.from(json['paymentsByStatus'] as Map),
      failedQueue: json['failedQueue'] as num,
      pendingRefunds: json['pendingRefunds'] as num,
      integrity: LedgerIntegrityDto.fromJson(
        json['integrity'] as Map<String, dynamic>,
      ),
    );

Map<String, dynamic> _$FinanceSummaryDtoToJson(FinanceSummaryDto instance) =>
    <String, dynamic>{
      'from': instance.from,
      'to': instance.to,
      'byPurpose': instance.byPurpose,
      'paymentsByStatus': instance.paymentsByStatus,
      'failedQueue': instance.failedQueue,
      'pendingRefunds': instance.pendingRefunds,
      'integrity': instance.integrity,
    };
