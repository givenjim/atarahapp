// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_economy_organisations_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1EconomyOrganisationsIdResponse
_$GetApiV1EconomyOrganisationsIdResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1EconomyOrganisationsIdResponse(
      data: OrganisationDetailDto.fromJson(
        json['data'] as Map<String, dynamic>,
      ),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1EconomyOrganisationsIdResponseToJson(
  GetApiV1EconomyOrganisationsIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
