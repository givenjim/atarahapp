// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_economy_stats_refresh_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminEconomyStatsRefreshResponse
_$PostApiV1AdminEconomyStatsRefreshResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminEconomyStatsRefreshResponse(
  data: RefreshQueuedDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminEconomyStatsRefreshResponseToJson(
  PostApiV1AdminEconomyStatsRefreshResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
