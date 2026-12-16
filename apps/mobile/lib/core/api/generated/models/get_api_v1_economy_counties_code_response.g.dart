// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_economy_counties_code_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1EconomyCountiesCodeResponse
_$GetApiV1EconomyCountiesCodeResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1EconomyCountiesCodeResponse(
      data: CountyEcosystemDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1EconomyCountiesCodeResponseToJson(
  GetApiV1EconomyCountiesCodeResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
