// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ai_tone_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AiToneDto _$AiToneDtoFromJson(Map<String, dynamic> json) => AiToneDto(
  tone: json['tone'] == null
      ? null
      : AiToneDtoTone.fromJson(json['tone'] as String),
);

Map<String, dynamic> _$AiToneDtoToJson(AiToneDto instance) => <String, dynamic>{
  'tone': instance.tone,
};
