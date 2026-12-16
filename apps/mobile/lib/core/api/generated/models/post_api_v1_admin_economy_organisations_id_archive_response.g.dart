// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_economy_organisations_id_archive_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminEconomyOrganisationsIdArchiveResponse
_$PostApiV1AdminEconomyOrganisationsIdArchiveResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminEconomyOrganisationsIdArchiveResponse(
  data: AdminOrganisationDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic>
_$PostApiV1AdminEconomyOrganisationsIdArchiveResponseToJson(
  PostApiV1AdminEconomyOrganisationsIdArchiveResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
