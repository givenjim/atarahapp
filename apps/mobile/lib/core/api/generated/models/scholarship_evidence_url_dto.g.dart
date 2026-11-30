// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'scholarship_evidence_url_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ScholarshipEvidenceUrlDto _$ScholarshipEvidenceUrlDtoFromJson(
  Map<String, dynamic> json,
) => ScholarshipEvidenceUrlDto(
  url: json['url'] as String,
  expiresAt: DateTime.parse(json['expiresAt'] as String),
  mimeType: json['mimeType'] as String,
);

Map<String, dynamic> _$ScholarshipEvidenceUrlDtoToJson(
  ScholarshipEvidenceUrlDto instance,
) => <String, dynamic>{
  'url': instance.url,
  'expiresAt': instance.expiresAt.toIso8601String(),
  'mimeType': instance.mimeType,
};
