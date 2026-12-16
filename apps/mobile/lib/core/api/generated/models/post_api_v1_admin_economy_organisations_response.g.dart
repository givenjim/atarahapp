// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_economy_organisations_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminEconomyOrganisationsResponse
_$PostApiV1AdminEconomyOrganisationsResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminEconomyOrganisationsResponse(
  data: AdminOrganisationDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminEconomyOrganisationsResponseToJson(
  PostApiV1AdminEconomyOrganisationsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
