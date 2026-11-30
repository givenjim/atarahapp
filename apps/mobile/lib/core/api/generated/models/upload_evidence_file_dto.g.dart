// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'upload_evidence_file_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UploadEvidenceFileDto _$UploadEvidenceFileDtoFromJson(
  Map<String, dynamic> json,
) => UploadEvidenceFileDto(
  kind: UploadEvidenceFileDtoKind.fromJson(json['kind'] as String),
  mimeType: json['mimeType'] as String,
  sizeBytes: json['sizeBytes'] as num,
);

Map<String, dynamic> _$UploadEvidenceFileDtoToJson(
  UploadEvidenceFileDto instance,
) => <String, dynamic>{
  'kind': instance.kind,
  'mimeType': instance.mimeType,
  'sizeBytes': instance.sizeBytes,
};
