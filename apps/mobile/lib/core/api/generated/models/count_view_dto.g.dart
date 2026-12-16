// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'count_view_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CountViewDto _$CountViewDtoFromJson(Map<String, dynamic> json) => CountViewDto(
  label: json['label'] as String,
  suppressed: json['suppressed'] as bool,
  count: json['count'] as num?,
);

Map<String, dynamic> _$CountViewDtoToJson(CountViewDto instance) =>
    <String, dynamic>{
      'count': instance.count,
      'label': instance.label,
      'suppressed': instance.suppressed,
    };
