// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'org_import_result_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrgImportResultDto _$OrgImportResultDtoFromJson(Map<String, dynamic> json) =>
    OrgImportResultDto(
      created: json['created'] as num,
      skipped: json['skipped'] as num,
      issues: (json['issues'] as List<dynamic>)
          .map((e) => OrgImportIssueDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    );

Map<String, dynamic> _$OrgImportResultDtoToJson(OrgImportResultDto instance) =>
    <String, dynamic>{
      'created': instance.created,
      'skipped': instance.skipped,
      'issues': instance.issues,
    };
