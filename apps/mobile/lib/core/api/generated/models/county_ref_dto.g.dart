// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'county_ref_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CountyRefDto _$CountyRefDtoFromJson(Map<String, dynamic> json) => CountyRefDto(
  id: json['id'] as String,
  code: json['code'] as String,
  name: json['name'] as String,
  number: json['number'] as num,
);

Map<String, dynamic> _$CountyRefDtoToJson(CountyRefDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'code': instance.code,
      'name': instance.name,
      'number': instance.number,
    };
