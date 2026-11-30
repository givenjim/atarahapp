// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'scholarship_evidence_upload_dto_kind.dart';

part 'scholarship_evidence_upload_dto.g.dart';

@JsonSerializable()
class ScholarshipEvidenceUploadDto {
  const ScholarshipEvidenceUploadDto({
    required this.kind,
    required this.mimeType,
    required this.sizeBytes,
  });

  factory ScholarshipEvidenceUploadDto.fromJson(Map<String, Object?> json) =>
      _$ScholarshipEvidenceUploadDtoFromJson(json);

  final ScholarshipEvidenceUploadDtoKind kind;
  final String mimeType;

  /// Exact size in bytes.
  final num sizeBytes;

  Map<String, Object?> toJson() => _$ScholarshipEvidenceUploadDtoToJson(this);
}
