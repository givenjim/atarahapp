// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'evidence_item_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

EvidenceItemDto _$EvidenceItemDtoFromJson(Map<String, dynamic> json) =>
    EvidenceItemDto(
      id: json['id'] as String,
      type: VerificationEvidenceType.fromJson(json['type'] as String),
      fileStatus: json['fileStatus'] as String?,
      purged: json['purged'] as bool,
      createdAt: DateTime.parse(json['createdAt'] as String),
      label: json['label'] as String?,
      projectId: json['projectId'] as String?,
      projectTitle: json['projectTitle'] as String?,
      url: json['url'] as String?,
      referenceId: json['referenceId'] as String?,
    );

Map<String, dynamic> _$EvidenceItemDtoToJson(EvidenceItemDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'type': instance.type,
      'label': instance.label,
      'projectId': instance.projectId,
      'projectTitle': instance.projectTitle,
      'url': instance.url,
      'referenceId': instance.referenceId,
      'fileStatus': instance.fileStatus,
      'purged': instance.purged,
      'createdAt': instance.createdAt.toIso8601String(),
    };
