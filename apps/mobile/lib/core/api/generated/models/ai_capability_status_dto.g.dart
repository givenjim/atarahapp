// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ai_capability_status_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AiCapabilityStatusDto _$AiCapabilityStatusDtoFromJson(
  Map<String, dynamic> json,
) => AiCapabilityStatusDto(
  id: AiCapabilityStatusDtoId.fromJson(json['id'] as String),
  label: json['label'] as String,
  available: json['available'] as bool,
  testMode: json['testMode'] as bool,
);

Map<String, dynamic> _$AiCapabilityStatusDtoToJson(
  AiCapabilityStatusDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'label': instance.label,
  'available': instance.available,
  'testMode': instance.testMode,
};
