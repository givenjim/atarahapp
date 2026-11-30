// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ledger_integrity_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LedgerIntegrityDto _$LedgerIntegrityDtoFromJson(Map<String, dynamic> json) =>
    LedgerIntegrityDto(
      paymentsMinor: json['paymentsMinor'] as num,
      refundsMinor: json['refundsMinor'] as num,
      ledgerGrossMinor: json['ledgerGrossMinor'] as num,
      feeNetMismatches: json['feeNetMismatches'] as num,
      reconciled: json['reconciled'] as bool,
    );

Map<String, dynamic> _$LedgerIntegrityDtoToJson(LedgerIntegrityDto instance) =>
    <String, dynamic>{
      'paymentsMinor': instance.paymentsMinor,
      'refundsMinor': instance.refundsMinor,
      'ledgerGrossMinor': instance.ledgerGrossMinor,
      'feeNetMismatches': instance.feeNetMismatches,
      'reconciled': instance.reconciled,
    };
