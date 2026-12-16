// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'organisation_type.dart';

part 'org_import_preview_row_dto.g.dart';

@JsonSerializable()
class OrgImportPreviewRowDto {
  const OrgImportPreviewRowDto({
    required this.line,
    required this.name,
    required this.type,
    required this.alreadyExists,
    this.county,
  });
  
  factory OrgImportPreviewRowDto.fromJson(Map<String, Object?> json) => _$OrgImportPreviewRowDtoFromJson(json);
  
  final num line;
  final String name;
  final OrganisationType type;
  final String? county;
  final bool alreadyExists;

  Map<String, Object?> toJson() => _$OrgImportPreviewRowDtoToJson(this);
}
