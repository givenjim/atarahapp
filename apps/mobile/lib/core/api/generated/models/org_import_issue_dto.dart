// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'org_import_issue_dto.g.dart';

@JsonSerializable()
class OrgImportIssueDto {
  const OrgImportIssueDto({
    required this.line,
    required this.message,
    this.column,
  });
  
  factory OrgImportIssueDto.fromJson(Map<String, Object?> json) => _$OrgImportIssueDtoFromJson(json);
  
  final num line;
  final String? column;
  final String message;

  Map<String, Object?> toJson() => _$OrgImportIssueDtoToJson(this);
}
