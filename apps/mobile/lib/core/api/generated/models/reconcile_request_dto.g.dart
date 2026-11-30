// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reconcile_request_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReconcileRequestDto _$ReconcileRequestDtoFromJson(Map<String, dynamic> json) =>
    ReconcileRequestDto(
      csv: json['csv'] as String,
      toleranceDays: json['toleranceDays'] as num? ?? 1,
    );

Map<String, dynamic> _$ReconcileRequestDtoToJson(
  ReconcileRequestDto instance,
) => <String, dynamic>{
  'csv': instance.csv,
  'toleranceDays': instance.toleranceDays,
};
