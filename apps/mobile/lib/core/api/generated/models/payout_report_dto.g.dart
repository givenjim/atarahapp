// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'payout_report_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PayoutReportDto _$PayoutReportDtoFromJson(Map<String, dynamic> json) =>
    PayoutReportDto(
      from: DateTime.parse(json['from'] as String),
      to: DateTime.parse(json['to'] as String),
      rows: (json['rows'] as List<dynamic>)
          .map((e) => PayoutRowDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    );

Map<String, dynamic> _$PayoutReportDtoToJson(PayoutReportDto instance) =>
    <String, dynamic>{
      'from': instance.from.toIso8601String(),
      'to': instance.to.toIso8601String(),
      'rows': instance.rows,
    };
