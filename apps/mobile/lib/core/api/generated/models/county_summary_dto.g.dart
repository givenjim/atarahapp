// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'county_summary_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CountySummaryDto _$CountySummaryDtoFromJson(Map<String, dynamic> json) =>
    CountySummaryDto(
      id: json['id'] as String,
      code: json['code'] as String,
      name: json['name'] as String,
      number: json['number'] as num,
      creatives: CountViewDto.fromJson(
        json['creatives'] as Map<String, dynamic>,
      ),
      organisations: json['organisations'] as num,
      openOpportunities: json['openOpportunities'] as num,
    );

Map<String, dynamic> _$CountySummaryDtoToJson(CountySummaryDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'code': instance.code,
      'name': instance.name,
      'number': instance.number,
      'creatives': instance.creatives,
      'organisations': instance.organisations,
      'openOpportunities': instance.openOpportunities,
    };
