// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'verification_evidence_type.dart';

part 'admin_evidence_dto.g.dart';

@JsonSerializable()
class AdminEvidenceDto {
  const AdminEvidenceDto({
    required this.id,
    required this.type,
    required this.isFile,
    required this.purged,
    this.label,
    this.url,
    this.projectId,
    this.projectTitle,
    this.projectRole,
    this.mimeType,
    this.purgeAfter,
  });

  factory AdminEvidenceDto.fromJson(Map<String, Object?> json) =>
      _$AdminEvidenceDtoFromJson(json);

  final String id;
  final VerificationEvidenceType type;
  final String? label;
  final String? url;
  final String? projectId;
  final String? projectTitle;
  final String? projectRole;

  /// The evidence is a stored file the assigned reviewer can open.
  final bool isFile;
  final String? mimeType;
  final bool purged;
  final DateTime? purgeAfter;

  Map<String, Object?> toJson() => _$AdminEvidenceDtoToJson(this);
}
