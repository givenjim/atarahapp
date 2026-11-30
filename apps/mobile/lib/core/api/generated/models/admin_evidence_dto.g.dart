// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_evidence_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminEvidenceDto _$AdminEvidenceDtoFromJson(Map<String, dynamic> json) =>
    AdminEvidenceDto(
      id: json['id'] as String,
      type: VerificationEvidenceType.fromJson(json['type'] as String),
      isFile: json['isFile'] as bool,
      purged: json['purged'] as bool,
      label: json['label'] as String?,
      url: json['url'] as String?,
      projectId: json['projectId'] as String?,
      projectTitle: json['projectTitle'] as String?,
      projectRole: json['projectRole'] as String?,
      mimeType: json['mimeType'] as String?,
      purgeAfter: json['purgeAfter'] == null
          ? null
          : DateTime.parse(json['purgeAfter'] as String),
    );

Map<String, dynamic> _$AdminEvidenceDtoToJson(AdminEvidenceDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'type': instance.type,
      'label': instance.label,
      'url': instance.url,
      'projectId': instance.projectId,
      'projectTitle': instance.projectTitle,
      'projectRole': instance.projectRole,
      'isFile': instance.isFile,
      'mimeType': instance.mimeType,
      'purged': instance.purged,
      'purgeAfter': instance.purgeAfter?.toIso8601String(),
    };
