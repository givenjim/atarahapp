// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'approve_case_dto.g.dart';

@JsonSerializable()
class ApproveCaseDto {
  const ApproveCaseDto({
    this.notes,
    this.expiresAt,
  });
  
  factory ApproveCaseDto.fromJson(Map<String, Object?> json) => _$ApproveCaseDtoFromJson(json);
  
  /// Reviewer-only notes.
  final String? notes;

  /// When the badge expires. Default: the platform setting; at most 24 months.
  final DateTime? expiresAt;

  Map<String, Object?> toJson() => _$ApproveCaseDtoToJson(this);
}
