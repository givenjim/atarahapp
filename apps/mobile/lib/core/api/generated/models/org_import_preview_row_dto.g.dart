// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'org_import_preview_row_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrgImportPreviewRowDto _$OrgImportPreviewRowDtoFromJson(
  Map<String, dynamic> json,
) => OrgImportPreviewRowDto(
  line: json['line'] as num,
  name: json['name'] as String,
  type: OrganisationType.fromJson(json['type'] as String),
  alreadyExists: json['alreadyExists'] as bool,
  county: json['county'] as String?,
);

Map<String, dynamic> _$OrgImportPreviewRowDtoToJson(
  OrgImportPreviewRowDto instance,
) => <String, dynamic>{
  'line': instance.line,
  'name': instance.name,
  'type': instance.type,
  'county': instance.county,
  'alreadyExists': instance.alreadyExists,
};
