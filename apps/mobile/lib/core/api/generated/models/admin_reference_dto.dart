// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'verification_reference_status.dart';

part 'admin_reference_dto.g.dart';

@JsonSerializable()
class AdminReferenceDto {
  const AdminReferenceDto({
    required this.id,
    required this.name,
    required this.emailMasked,
    required this.relationship,
    required this.status,
    this.comment,
    this.respondedAt,
  });

  factory AdminReferenceDto.fromJson(Map<String, Object?> json) =>
      _$AdminReferenceDtoFromJson(json);

  final String id;
  final String name;

  /// Masked.
  final String emailMasked;
  final String relationship;
  final VerificationReferenceStatus status;
  final String? comment;
  final DateTime? respondedAt;

  Map<String, Object?> toJson() => _$AdminReferenceDtoToJson(this);
}
