// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'reconcile_request_dto.g.dart';

@JsonSerializable()
class ReconcileRequestDto {
  const ReconcileRequestDto({
    required this.csv,
    this.toleranceDays = 1,
  });
  
  factory ReconcileRequestDto.fromJson(Map<String, Object?> json) => _$ReconcileRequestDtoFromJson(json);
  
  /// The provider statement as CSV text (header row with reference, amount and date columns; status optional). At most 1 MB and 5000 rows.
  final String csv;

  /// Days the dates may differ by.
  final num toleranceDays;

  Map<String, Object?> toJson() => _$ReconcileRequestDtoToJson(this);
}
