// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'org_import_issue_dto.dart';
import 'org_import_preview_row_dto.dart';

part 'org_import_report_dto.g.dart';

@JsonSerializable()
class OrgImportReportDto {
  const OrgImportReportDto({
    required this.totalCount,
    required this.validCount,
    required this.issues,
    required this.preview,
  });
  
  factory OrgImportReportDto.fromJson(Map<String, Object?> json) => _$OrgImportReportDtoFromJson(json);
  
  final num totalCount;
  final num validCount;
  final List<OrgImportIssueDto> issues;
  final List<OrgImportPreviewRowDto> preview;

  Map<String, Object?> toJson() => _$OrgImportReportDtoToJson(this);
}
