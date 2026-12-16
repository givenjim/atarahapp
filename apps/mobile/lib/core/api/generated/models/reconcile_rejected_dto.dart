// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'reconcile_rejected_dto.g.dart';

@JsonSerializable()
class ReconcileRejectedDto {
  const ReconcileRejectedDto({
    required this.line,
    required this.reason,
  });
  
  factory ReconcileRejectedDto.fromJson(Map<String, Object?> json) => _$ReconcileRejectedDtoFromJson(json);
  
  final num line;
  final String reason;

  Map<String, Object?> toJson() => _$ReconcileRejectedDtoToJson(this);
}
