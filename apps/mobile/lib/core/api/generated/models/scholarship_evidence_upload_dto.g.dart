// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'scholarship_evidence_upload_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ScholarshipEvidenceUploadDto _$ScholarshipEvidenceUploadDtoFromJson(
  Map<String, dynamic> json,
) => ScholarshipEvidenceUploadDto(
  kind: ScholarshipEvidenceUploadDtoKind.fromJson(json['kind'] as String),
  mimeType: json['mimeType'] as String,
  sizeBytes: json['sizeBytes'] as num,
);

Map<String, dynamic> _$ScholarshipEvidenceUploadDtoToJson(
  ScholarshipEvidenceUploadDto instance,
) => <String, dynamic>{
  'kind': instance.kind,
  'mimeType': instance.mimeType,
  'sizeBytes': instance.sizeBytes,
};
