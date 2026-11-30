// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'apply_scholarship_dto_category.dart';

part 'apply_scholarship_dto.g.dart';

@JsonSerializable()
class ApplyScholarshipDto {
  const ApplyScholarshipDto({
    required this.category,
    required this.institution,
    required this.statement,
    this.evidenceMediaId,
  });

  factory ApplyScholarshipDto.fromJson(Map<String, Object?> json) =>
      _$ApplyScholarshipDtoFromJson(json);

  final ApplyScholarshipDtoCategory category;

  /// Institution or programme.
  final String institution;

  /// A short statement.
  final String statement;

  /// An evidence upload from POST /me/scholarship/evidence.
  final String? evidenceMediaId;

  Map<String, Object?> toJson() => _$ApplyScholarshipDtoToJson(this);
}
