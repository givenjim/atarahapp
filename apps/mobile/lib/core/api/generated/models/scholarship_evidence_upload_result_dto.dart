// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'scholarship_evidence_upload_result_dto.g.dart';

@JsonSerializable()
class ScholarshipEvidenceUploadResultDto {
  const ScholarshipEvidenceUploadResultDto({
    required this.id,
    required this.uploadUrl,
    required this.method,
    required this.headers,
    required this.expiresAt,
  });

  factory ScholarshipEvidenceUploadResultDto.fromJson(
    Map<String, Object?> json,
  ) => _$ScholarshipEvidenceUploadResultDtoFromJson(json);

  final String id;
  final String uploadUrl;
  final String method;
  final Map<String, String> headers;
  final DateTime expiresAt;

  Map<String, Object?> toJson() =>
      _$ScholarshipEvidenceUploadResultDtoToJson(this);
}
