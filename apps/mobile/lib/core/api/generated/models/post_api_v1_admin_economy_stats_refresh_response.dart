// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'refresh_queued_dto.dart';

part 'post_api_v1_admin_economy_stats_refresh_response.g.dart';

@JsonSerializable()
class PostApiV1AdminEconomyStatsRefreshResponse {
  const PostApiV1AdminEconomyStatsRefreshResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AdminEconomyStatsRefreshResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AdminEconomyStatsRefreshResponseFromJson(json);
  
  final RefreshQueuedDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AdminEconomyStatsRefreshResponseToJson(this);
}
