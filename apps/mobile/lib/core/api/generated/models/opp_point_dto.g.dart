// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'opp_point_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OppPointDto _$OppPointDtoFromJson(Map<String, dynamic> json) => OppPointDto(
  kind: json['kind'] as String,
  tone: json['tone'] as String,
  title: json['title'] as String,
  text: json['text'] as String,
);

Map<String, dynamic> _$OppPointDtoToJson(OppPointDto instance) =>
    <String, dynamic>{
      'kind': instance.kind,
      'tone': instance.tone,
      'title': instance.title,
      'text': instance.text,
    };
