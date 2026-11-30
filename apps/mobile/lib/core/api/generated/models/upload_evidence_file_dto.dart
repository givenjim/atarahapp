// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'upload_evidence_file_dto_kind.dart';

part 'upload_evidence_file_dto.g.dart';

@JsonSerializable()
class UploadEvidenceFileDto {
  const UploadEvidenceFileDto({
    required this.kind,
    required this.mimeType,
    required this.sizeBytes,
  });

  factory UploadEvidenceFileDto.fromJson(Map<String, Object?> json) =>
      _$UploadEvidenceFileDtoFromJson(json);

  final UploadEvidenceFileDtoKind kind;
  final String mimeType;
  final num sizeBytes;

  Map<String, Object?> toJson() => _$UploadEvidenceFileDtoToJson(this);
}
