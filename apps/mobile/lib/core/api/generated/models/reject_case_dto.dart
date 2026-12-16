// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'reject_case_dto.g.dart';

@JsonSerializable()
class RejectCaseDto {
  const RejectCaseDto({
    required this.feedback,
    this.notes,
  });
  
  factory RejectCaseDto.fromJson(Map<String, Object?> json) => _$RejectCaseDtoFromJson(json);
  
  /// Feedback the applicant will read.
  final String feedback;
  final String? notes;

  Map<String, Object?> toJson() => _$RejectCaseDtoToJson(this);
}
