// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'evidence_access_dto.g.dart';

@JsonSerializable()
class EvidenceAccessDto {
  const EvidenceAccessDto({
    required this.url,
    required this.expiresAt,
    required this.watermark,
    required this.mimeType,
  });

  factory EvidenceAccessDto.fromJson(Map<String, Object?> json) =>
      _$EvidenceAccessDtoFromJson(json);

  /// Signed address that stops working after expiresAt.
  final String url;
  final DateTime expiresAt;

  /// Overlay this on the evidence. Images also have it burned in.
  final String watermark;
  final String mimeType;

  Map<String, Object?> toJson() => _$EvidenceAccessDtoToJson(this);
}
