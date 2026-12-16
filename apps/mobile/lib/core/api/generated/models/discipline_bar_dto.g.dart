// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'discipline_bar_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DisciplineBarDto _$DisciplineBarDtoFromJson(Map<String, dynamic> json) =>
    DisciplineBarDto(
      disciplineId: json['disciplineId'] as String,
      name: json['name'] as String,
      count: CountViewDto.fromJson(json['count'] as Map<String, dynamic>),
      share: json['share'] as num?,
    );

Map<String, dynamic> _$DisciplineBarDtoToJson(DisciplineBarDto instance) =>
    <String, dynamic>{
      'disciplineId': instance.disciplineId,
      'name': instance.name,
      'count': instance.count,
      'share': instance.share,
    };
