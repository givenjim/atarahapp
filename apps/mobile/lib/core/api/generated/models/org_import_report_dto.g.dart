// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'org_import_report_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrgImportReportDto _$OrgImportReportDtoFromJson(Map<String, dynamic> json) =>
    OrgImportReportDto(
      totalCount: json['totalCount'] as num,
      validCount: json['validCount'] as num,
      issues: (json['issues'] as List<dynamic>)
          .map((e) => OrgImportIssueDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      preview: (json['preview'] as List<dynamic>)
          .map(
            (e) => OrgImportPreviewRowDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    );

Map<String, dynamic> _$OrgImportReportDtoToJson(OrgImportReportDto instance) =>
    <String, dynamic>{
      'totalCount': instance.totalCount,
      'validCount': instance.validCount,
      'issues': instance.issues,
      'preview': instance.preview,
    };
