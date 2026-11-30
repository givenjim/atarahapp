// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'verification_subject_type.dart';

part 'admin_case_count_dto.g.dart';

@JsonSerializable()
class AdminCaseCountDto {
  const AdminCaseCountDto({
    required this.subjectType,
    required this.waiting,
    required this.underReview,
    required this.overdue,
    this.oldestHours,
  });

  factory AdminCaseCountDto.fromJson(Map<String, Object?> json) =>
      _$AdminCaseCountDtoFromJson(json);

  final VerificationSubjectType subjectType;
  final num waiting;
  final num underReview;
  final num overdue;

  /// Age in hours of the oldest waiting case.
  final num? oldestHours;

  Map<String, Object?> toJson() => _$AdminCaseCountDtoToJson(this);
}
