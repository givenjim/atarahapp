// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'county_ecosystem_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CountyEcosystemDto _$CountyEcosystemDtoFromJson(Map<String, dynamic> json) =>
    CountyEcosystemDto(
      county: CountyRefDto.fromJson(json['county'] as Map<String, dynamic>),
      creatives: CountViewDto.fromJson(
        json['creatives'] as Map<String, dynamic>,
      ),
      organisationsCount: json['organisationsCount'] as num,
      openOpportunities: json['openOpportunities'] as num,
      disciplines: (json['disciplines'] as List<dynamic>)
          .map((e) => DisciplineBarDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      organisations: (json['organisations'] as List<dynamic>)
          .map((e) => OrganisationCardDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      risingTalent: (json['risingTalent'] as List<dynamic>)
          .map((e) => CreativeCardDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      computedAt: json['computedAt'] == null
          ? null
          : DateTime.parse(json['computedAt'] as String),
    );

Map<String, dynamic> _$CountyEcosystemDtoToJson(CountyEcosystemDto instance) =>
    <String, dynamic>{
      'county': instance.county,
      'creatives': instance.creatives,
      'organisationsCount': instance.organisationsCount,
      'openOpportunities': instance.openOpportunities,
      'computedAt': instance.computedAt?.toIso8601String(),
      'disciplines': instance.disciplines,
      'organisations': instance.organisations,
      'risingTalent': instance.risingTalent,
    };
