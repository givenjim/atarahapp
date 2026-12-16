// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_economy_stats_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminEconomyStatsResponse _$GetApiV1AdminEconomyStatsResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminEconomyStatsResponse(
  data: StatsStatusDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminEconomyStatsResponseToJson(
  GetApiV1AdminEconomyStatsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
