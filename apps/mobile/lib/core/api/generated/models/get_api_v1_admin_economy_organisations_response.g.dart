// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_economy_organisations_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminEconomyOrganisationsResponse
_$GetApiV1AdminEconomyOrganisationsResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminEconomyOrganisationsResponse(
  data: (json['data'] as List<dynamic>)
      .map((e) => AdminOrganisationDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminEconomyOrganisationsResponseToJson(
  GetApiV1AdminEconomyOrganisationsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
