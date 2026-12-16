// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'data_quality_item_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DataQualityItemDto _$DataQualityItemDtoFromJson(Map<String, dynamic> json) =>
    DataQualityItemDto(
      id: json['id'] as String,
      label: json['label'] as String,
      detail: json['detail'] as String?,
    );

Map<String, dynamic> _$DataQualityItemDtoToJson(DataQualityItemDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'label': instance.label,
      'detail': instance.detail,
    };
