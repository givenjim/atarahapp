// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'accept_consent_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AcceptConsentDto _$AcceptConsentDtoFromJson(Map<String, dynamic> json) =>
    AcceptConsentDto(
      documentType: LegalDocumentType.fromJson(json['documentType'] as String),
      version: json['version'] as String,
    );

Map<String, dynamic> _$AcceptConsentDtoToJson(AcceptConsentDto instance) =>
    <String, dynamic>{
      'documentType': instance.documentType,
      'version': instance.version,
    };
