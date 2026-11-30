// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_case_count_dto.dart';

part 'admin_summary_dto.g.dart';

@JsonSerializable()
class AdminSummaryDto {
  const AdminSummaryDto({
    required this.slaWorkingDays,
    required this.byType,
    required this.expiringSoon,
  });

  factory AdminSummaryDto.fromJson(Map<String, Object?> json) =>
      _$AdminSummaryDtoFromJson(json);

  final num slaWorkingDays;
  final List<AdminCaseCountDto> byType;

  /// Verified badges that expire within 30 days.
  final num expiringSoon;

  Map<String, Object?> toJson() => _$AdminSummaryDtoToJson(this);
}
