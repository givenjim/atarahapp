// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'legal_document_type.dart';

part 'consent_item_dto.g.dart';

@JsonSerializable()
class ConsentItemDto {
  const ConsentItemDto({
    required this.documentType,
    required this.needsReaccept,
    this.acceptedVersion,
    this.acceptedAt,
    this.currentVersion,
  });
  
  factory ConsentItemDto.fromJson(Map<String, Object?> json) => _$ConsentItemDtoFromJson(json);
  
  final LegalDocumentType documentType;
  final String? acceptedVersion;
  final DateTime? acceptedAt;
  final String? currentVersion;
  final bool needsReaccept;

  Map<String, Object?> toJson() => _$ConsentItemDtoToJson(this);
}
