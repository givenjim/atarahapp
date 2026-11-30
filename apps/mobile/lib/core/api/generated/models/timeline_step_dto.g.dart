// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'timeline_step_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

TimelineStepDto _$TimelineStepDtoFromJson(Map<String, dynamic> json) =>
    TimelineStepDto(
      key: TimelineStepDtoKey.fromJson(json['key'] as String),
      label: json['label'] as String,
      state: TimelineStepDtoState.fromJson(json['state'] as String),
      at: json['at'] == null ? null : DateTime.parse(json['at'] as String),
    );

Map<String, dynamic> _$TimelineStepDtoToJson(TimelineStepDto instance) =>
    <String, dynamic>{
      'key': instance.key,
      'label': instance.label,
      'state': instance.state,
      'at': instance.at?.toIso8601String(),
    };
