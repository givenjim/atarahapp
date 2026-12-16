// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_economy_organisations_import_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminEconomyOrganisationsImportResponse
_$PostApiV1AdminEconomyOrganisationsImportResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminEconomyOrganisationsImportResponse(
  data: OrgImportResultDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminEconomyOrganisationsImportResponseToJson(
  PostApiV1AdminEconomyOrganisationsImportResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
