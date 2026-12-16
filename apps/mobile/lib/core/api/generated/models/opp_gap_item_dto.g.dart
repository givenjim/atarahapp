// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'opp_gap_item_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OppGapItemDto _$OppGapItemDtoFromJson(Map<String, dynamic> json) =>
    OppGapItemDto(
      ruleId: json['ruleId'] as String,
      label: json['label'] as String,
      detail: json['detail'] as String?,
      fixLabel: json['fixLabel'] as String?,
      fixPath: json['fixPath'] as String?,
    );

Map<String, dynamic> _$OppGapItemDtoToJson(OppGapItemDto instance) =>
    <String, dynamic>{
      'ruleId': instance.ruleId,
      'label': instance.label,
      'detail': instance.detail,
      'fixLabel': instance.fixLabel,
      'fixPath': instance.fixPath,
    };
