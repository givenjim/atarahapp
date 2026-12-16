// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'org_import_issue_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrgImportIssueDto _$OrgImportIssueDtoFromJson(Map<String, dynamic> json) =>
    OrgImportIssueDto(
      line: json['line'] as num,
      message: json['message'] as String,
      column: json['column'] as String?,
    );

Map<String, dynamic> _$OrgImportIssueDtoToJson(OrgImportIssueDto instance) =>
    <String, dynamic>{
      'line': instance.line,
      'column': instance.column,
      'message': instance.message,
    };
