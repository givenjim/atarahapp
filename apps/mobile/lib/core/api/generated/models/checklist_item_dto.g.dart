// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'checklist_item_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ChecklistItemDto _$ChecklistItemDtoFromJson(Map<String, dynamic> json) =>
    ChecklistItemDto(
      id: json['id'] as String,
      label: json['label'] as String,
      done: json['done'] as bool,
      source: json['source'] as String,
      fixLabel: json['fixLabel'] as String?,
      fixPath: json['fixPath'] as String?,
    );

Map<String, dynamic> _$ChecklistItemDtoToJson(ChecklistItemDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'label': instance.label,
      'done': instance.done,
      'source': instance.source,
      'fixLabel': instance.fixLabel,
      'fixPath': instance.fixPath,
    };
