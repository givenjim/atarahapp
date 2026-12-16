// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_economy_organisations_id_publish_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminEconomyOrganisationsIdPublishResponse
_$PostApiV1AdminEconomyOrganisationsIdPublishResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminEconomyOrganisationsIdPublishResponse(
  data: AdminOrganisationDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic>
_$PostApiV1AdminEconomyOrganisationsIdPublishResponseToJson(
  PostApiV1AdminEconomyOrganisationsIdPublishResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
