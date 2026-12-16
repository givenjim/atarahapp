// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'patch_api_v1_admin_economy_organisations_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PatchApiV1AdminEconomyOrganisationsIdResponse
_$PatchApiV1AdminEconomyOrganisationsIdResponseFromJson(
  Map<String, dynamic> json,
) => PatchApiV1AdminEconomyOrganisationsIdResponse(
  data: AdminOrganisationDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PatchApiV1AdminEconomyOrganisationsIdResponseToJson(
  PatchApiV1AdminEconomyOrganisationsIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
