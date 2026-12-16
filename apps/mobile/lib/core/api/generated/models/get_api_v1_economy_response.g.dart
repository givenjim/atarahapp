// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_economy_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1EconomyResponse _$GetApiV1EconomyResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1EconomyResponse(
  data: EconomyOverviewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1EconomyResponseToJson(
  GetApiV1EconomyResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
