// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'data_quality_check_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DataQualityCheckDto _$DataQualityCheckDtoFromJson(Map<String, dynamic> json) =>
    DataQualityCheckDto(
      key: json['key'] as String,
      title: json['title'] as String,
      count: json['count'] as num,
      items: (json['items'] as List<dynamic>)
          .map((e) => DataQualityItemDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    );

Map<String, dynamic> _$DataQualityCheckDtoToJson(
  DataQualityCheckDto instance,
) => <String, dynamic>{
  'key': instance.key,
  'title': instance.title,
  'count': instance.count,
  'items': instance.items,
};
