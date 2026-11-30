// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'scholarship_evidence_upload_result_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ScholarshipEvidenceUploadResultDto _$ScholarshipEvidenceUploadResultDtoFromJson(
  Map<String, dynamic> json,
) => ScholarshipEvidenceUploadResultDto(
  id: json['id'] as String,
  uploadUrl: json['uploadUrl'] as String,
  method: json['method'] as String,
  headers: Map<String, String>.from(json['headers'] as Map),
  expiresAt: DateTime.parse(json['expiresAt'] as String),
);

Map<String, dynamic> _$ScholarshipEvidenceUploadResultDtoToJson(
  ScholarshipEvidenceUploadResultDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'uploadUrl': instance.uploadUrl,
  'method': instance.method,
  'headers': instance.headers,
  'expiresAt': instance.expiresAt.toIso8601String(),
};
