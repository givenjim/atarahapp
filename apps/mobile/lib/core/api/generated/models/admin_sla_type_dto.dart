// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'verification_subject_type.dart';

part 'admin_sla_type_dto.g.dart';

@JsonSerializable()
class AdminSlaTypeDto {
  const AdminSlaTypeDto({
    required this.subjectType,
    required this.open,
    required this.overdue,
    required this.ageUnder24h,
    required this.age1to3d,
    required this.ageOver3d,
    required this.approved30d,
    required this.rejected30d,
    required this.decided7d,
    this.medianHoursToDecision30d,
  });

  factory AdminSlaTypeDto.fromJson(Map<String, Object?> json) =>
      _$AdminSlaTypeDtoFromJson(json);

  final VerificationSubjectType subjectType;

  /// Open cases (submitted or under review).
  final num open;
  final num overdue;

  /// Open cases submitted less than 24 hours ago.
  final num ageUnder24h;

  /// Open cases 1 to 3 days old.
  final num age1to3d;

  /// Open cases more than 3 days old.
  final num ageOver3d;

  /// Approved in the last 30 days.
  final num approved30d;

  /// Rejected in the last 30 days.
  final num rejected30d;

  /// Decided (approved or rejected) in the last 7 days.
  final num decided7d;

  /// Median hours from submission to decision, last 30 days.
  final num? medianHoursToDecision30d;

  Map<String, Object?> toJson() => _$AdminSlaTypeDtoToJson(this);
}
