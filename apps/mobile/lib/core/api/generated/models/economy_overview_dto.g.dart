// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'economy_overview_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

EconomyOverviewDto _$EconomyOverviewDtoFromJson(Map<String, dynamic> json) =>
    EconomyOverviewDto(
      country: CountryLiteDto.fromJson(json['country'] as Map<String, dynamic>),
      countiesCount: json['countiesCount'] as num,
      creatives: CountViewDto.fromJson(
        json['creatives'] as Map<String, dynamic>,
      ),
      openOpportunities: json['openOpportunities'] as num,
      organisations: json['organisations'] as num,
      counties: (json['counties'] as List<dynamic>)
          .map((e) => CountySummaryDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      computedAt: json['computedAt'] == null
          ? null
          : DateTime.parse(json['computedAt'] as String),
    );

Map<String, dynamic> _$EconomyOverviewDtoToJson(EconomyOverviewDto instance) =>
    <String, dynamic>{
      'country': instance.country,
      'countiesCount': instance.countiesCount,
      'creatives': instance.creatives,
      'openOpportunities': instance.openOpportunities,
      'organisations': instance.organisations,
      'computedAt': instance.computedAt?.toIso8601String(),
      'counties': instance.counties,
    };
