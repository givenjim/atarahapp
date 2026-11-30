// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'reference_request_dto_about.dart';
import 'verification_reference_status.dart';

part 'reference_request_dto.g.dart';

@JsonSerializable()
class ReferenceRequestDto {
  const ReferenceRequestDto({
    required this.refereeName,
    required this.applicantName,
    required this.relationship,
    required this.about,
    required this.status,
    this.skillName,
  });

  factory ReferenceRequestDto.fromJson(Map<String, Object?> json) =>
      _$ReferenceRequestDtoFromJson(json);

  final String refereeName;

  /// The applicant, by display name only.
  final String applicantName;
  final String relationship;
  final ReferenceRequestDtoAbout about;

  /// The skill, when the request is about one.
  final String? skillName;
  final VerificationReferenceStatus status;

  Map<String, Object?> toJson() => _$ReferenceRequestDtoToJson(this);
}
