// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'scholarship_evidence_url_dto.g.dart';

@JsonSerializable()
class ScholarshipEvidenceUrlDto {
  const ScholarshipEvidenceUrlDto({
    required this.url,
    required this.expiresAt,
    required this.mimeType,
  });

  factory ScholarshipEvidenceUrlDto.fromJson(Map<String, Object?> json) =>
      _$ScholarshipEvidenceUrlDtoFromJson(json);

  final String url;
  final DateTime expiresAt;
  final String mimeType;

  Map<String, Object?> toJson() => _$ScholarshipEvidenceUrlDtoToJson(this);
}
