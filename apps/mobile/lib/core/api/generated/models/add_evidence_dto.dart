// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'add_evidence_dto_type.dart';

part 'add_evidence_dto.g.dart';

@JsonSerializable()
class AddEvidenceDto {
  const AddEvidenceDto({
    required this.type,
    this.mediaAssetId,
    this.projectId,
    this.url,
    this.label,
  });

  factory AddEvidenceDto.fromJson(Map<String, Object?> json) =>
      _$AddEvidenceDtoFromJson(json);

  /// References have their own route.
  final AddEvidenceDtoType type;

  /// GOVERNMENT_ID and DOCUMENT: the id from the evidence upload.
  final String? mediaAssetId;

  /// PORTFOLIO_PROJECT: one of your own projects.
  final String? projectId;

  /// LINK: an https address.
  final String? url;

  /// A short label, for example the name of a certificate.
  final String? label;

  Map<String, Object?> toJson() => _$AddEvidenceDtoToJson(this);
}
