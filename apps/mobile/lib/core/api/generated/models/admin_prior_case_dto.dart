// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'verification_status.dart';
import 'verification_subject_type.dart';

part 'admin_prior_case_dto.g.dart';

@JsonSerializable()
class AdminPriorCaseDto {
  const AdminPriorCaseDto({
    required this.id,
    required this.subjectType,
    required this.status,
    this.decidedAt,
    this.feedback,
  });

  factory AdminPriorCaseDto.fromJson(Map<String, Object?> json) =>
      _$AdminPriorCaseDtoFromJson(json);

  final String id;
  final VerificationSubjectType subjectType;
  final VerificationStatus status;
  final DateTime? decidedAt;
  final String? feedback;

  Map<String, Object?> toJson() => _$AdminPriorCaseDtoToJson(this);
}
