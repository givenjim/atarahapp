// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'stats_status_dto.dart';

part 'get_api_v1_admin_economy_stats_response.g.dart';

@JsonSerializable()
class GetApiV1AdminEconomyStatsResponse {
  const GetApiV1AdminEconomyStatsResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminEconomyStatsResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminEconomyStatsResponseFromJson(json);
  
  final StatsStatusDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminEconomyStatsResponseToJson(this);
}
