// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_economy_organisations_import_preview_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminEconomyOrganisationsImportPreviewResponse
_$PostApiV1AdminEconomyOrganisationsImportPreviewResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminEconomyOrganisationsImportPreviewResponse(
  data: OrgImportReportDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic>
_$PostApiV1AdminEconomyOrganisationsImportPreviewResponseToJson(
  PostApiV1AdminEconomyOrganisationsImportPreviewResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
