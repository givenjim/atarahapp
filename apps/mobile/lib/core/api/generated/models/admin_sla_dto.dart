// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_sla_type_dto.dart';

part 'admin_sla_dto.g.dart';

@JsonSerializable()
class AdminSlaDto {
  const AdminSlaDto({
    required this.slaWorkingDays,
    required this.byType,
    required this.totalOpen,
    required this.totalOverdue,
    required this.totalDecided30d,
  });

  factory AdminSlaDto.fromJson(Map<String, Object?> json) =>
      _$AdminSlaDtoFromJson(json);

  final num slaWorkingDays;
  final List<AdminSlaTypeDto> byType;

  /// Open and overdue across all types.
  final num totalOpen;
  final num totalOverdue;
  final num totalDecided30d;

  Map<String, Object?> toJson() => _$AdminSlaDtoToJson(this);
}
