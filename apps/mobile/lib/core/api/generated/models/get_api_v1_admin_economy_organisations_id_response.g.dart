// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_economy_organisations_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminEconomyOrganisationsIdResponse
_$GetApiV1AdminEconomyOrganisationsIdResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminEconomyOrganisationsIdResponse(
  data: AdminOrganisationDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminEconomyOrganisationsIdResponseToJson(
  GetApiV1AdminEconomyOrganisationsIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
