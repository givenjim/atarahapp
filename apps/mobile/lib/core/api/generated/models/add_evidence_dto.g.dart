// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'add_evidence_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AddEvidenceDto _$AddEvidenceDtoFromJson(Map<String, dynamic> json) =>
    AddEvidenceDto(
      type: AddEvidenceDtoType.fromJson(json['type'] as String),
      mediaAssetId: json['mediaAssetId'] as String?,
      projectId: json['projectId'] as String?,
      url: json['url'] as String?,
      label: json['label'] as String?,
    );

Map<String, dynamic> _$AddEvidenceDtoToJson(AddEvidenceDto instance) =>
    <String, dynamic>{
      'type': instance.type,
      'mediaAssetId': instance.mediaAssetId,
      'projectId': instance.projectId,
      'url': instance.url,
      'label': instance.label,
    };
