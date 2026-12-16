// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'org_import_issue_dto.dart';

part 'org_import_result_dto.g.dart';

@JsonSerializable()
class OrgImportResultDto {
  const OrgImportResultDto({
    required this.created,
    required this.skipped,
    required this.issues,
  });
  
  factory OrgImportResultDto.fromJson(Map<String, Object?> json) => _$OrgImportResultDtoFromJson(json);
  
  final num created;
  final num skipped;
  final List<OrgImportIssueDto> issues;

  Map<String, Object?> toJson() => _$OrgImportResultDtoToJson(this);
}
