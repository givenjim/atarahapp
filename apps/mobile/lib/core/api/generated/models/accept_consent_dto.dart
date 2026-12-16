// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'legal_document_type.dart';

part 'accept_consent_dto.g.dart';

@JsonSerializable()
class AcceptConsentDto {
  const AcceptConsentDto({
    required this.documentType,
    required this.version,
  });
  
  factory AcceptConsentDto.fromJson(Map<String, Object?> json) => _$AcceptConsentDtoFromJson(json);
  
  final LegalDocumentType documentType;

  /// The published version being accepted.
  final String version;

  Map<String, Object?> toJson() => _$AcceptConsentDtoToJson(this);
}
