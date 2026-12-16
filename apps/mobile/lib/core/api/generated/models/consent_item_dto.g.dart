// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'consent_item_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ConsentItemDto _$ConsentItemDtoFromJson(Map<String, dynamic> json) =>
    ConsentItemDto(
      documentType: LegalDocumentType.fromJson(json['documentType'] as String),
      needsReaccept: json['needsReaccept'] as bool,
      acceptedVersion: json['acceptedVersion'] as String?,
      acceptedAt: json['acceptedAt'] == null
          ? null
          : DateTime.parse(json['acceptedAt'] as String),
      currentVersion: json['currentVersion'] as String?,
    );

Map<String, dynamic> _$ConsentItemDtoToJson(ConsentItemDto instance) =>
    <String, dynamic>{
      'documentType': instance.documentType,
      'acceptedVersion': instance.acceptedVersion,
      'acceptedAt': instance.acceptedAt?.toIso8601String(),
      'currentVersion': instance.currentVersion,
      'needsReaccept': instance.needsReaccept,
    };
