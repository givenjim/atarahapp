// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'stats_status_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

StatsStatusDto _$StatsStatusDtoFromJson(Map<String, dynamic> json) =>
    StatsStatusDto(
      countiesWithStats: json['countiesWithStats'] as num,
      countiesTotal: json['countiesTotal'] as num,
      creatives: json['creatives'] as num,
      lastComputedAt: json['lastComputedAt'] == null
          ? null
          : DateTime.parse(json['lastComputedAt'] as String),
    );

Map<String, dynamic> _$StatsStatusDtoToJson(StatsStatusDto instance) =>
    <String, dynamic>{
      'lastComputedAt': instance.lastComputedAt?.toIso8601String(),
      'countiesWithStats': instance.countiesWithStats,
      'countiesTotal': instance.countiesTotal,
      'creatives': instance.creatives,
    };
