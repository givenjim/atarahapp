// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'org_import_report_dto.dart';

part 'post_api_v1_admin_economy_organisations_import_preview_response.g.dart';

@JsonSerializable()
class PostApiV1AdminEconomyOrganisationsImportPreviewResponse {
  const PostApiV1AdminEconomyOrganisationsImportPreviewResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AdminEconomyOrganisationsImportPreviewResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AdminEconomyOrganisationsImportPreviewResponseFromJson(json);
  
  final OrgImportReportDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AdminEconomyOrganisationsImportPreviewResponseToJson(this);
}
