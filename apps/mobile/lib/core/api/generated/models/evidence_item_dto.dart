// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'verification_evidence_type.dart';

part 'evidence_item_dto.g.dart';

@JsonSerializable()
class EvidenceItemDto {
  const EvidenceItemDto({
    required this.id,
    required this.type,
    required this.fileStatus,
    required this.purged,
    required this.createdAt,
    this.label,
    this.projectId,
    this.projectTitle,
    this.url,
    this.referenceId,
  });

  factory EvidenceItemDto.fromJson(Map<String, Object?> json) =>
      _$EvidenceItemDtoFromJson(json);

  final String id;
  final VerificationEvidenceType type;
  final String? label;
  final String? projectId;
  final String? projectTitle;
  final String? url;
  final String? referenceId;

  /// For uploaded files: PENDING_UPLOAD, UPLOADED, PROCESSING, READY, REJECTED. Never a download address.
  final String? fileStatus;

  /// The file was deleted under the retention rule.
  final bool purged;
  final DateTime createdAt;

  Map<String, Object?> toJson() => _$EvidenceItemDtoToJson(this);
}
