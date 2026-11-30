// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'requirement_state_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RequirementStateDto _$RequirementStateDtoFromJson(Map<String, dynamic> json) =>
    RequirementStateDto(
      key: json['key'] as String,
      label: json['label'] as String,
      description: json['description'] as String,
      minCount: json['minCount'] as num,
      count: json['count'] as num,
      met: json['met'] as bool,
    );

Map<String, dynamic> _$RequirementStateDtoToJson(
  RequirementStateDto instance,
) => <String, dynamic>{
  'key': instance.key,
  'label': instance.label,
  'description': instance.description,
  'minCount': instance.minCount,
  'count': instance.count,
  'met': instance.met,
};
