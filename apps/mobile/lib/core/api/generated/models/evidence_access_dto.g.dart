// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'evidence_access_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

EvidenceAccessDto _$EvidenceAccessDtoFromJson(Map<String, dynamic> json) =>
    EvidenceAccessDto(
      url: json['url'] as String,
      expiresAt: DateTime.parse(json['expiresAt'] as String),
      watermark: json['watermark'] as String,
      mimeType: json['mimeType'] as String,
    );

Map<String, dynamic> _$EvidenceAccessDtoToJson(EvidenceAccessDto instance) =>
    <String, dynamic>{
      'url': instance.url,
      'expiresAt': instance.expiresAt.toIso8601String(),
      'watermark': instance.watermark,
      'mimeType': instance.mimeType,
    };
