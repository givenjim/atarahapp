// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'approve_case_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ApproveCaseDto _$ApproveCaseDtoFromJson(Map<String, dynamic> json) =>
    ApproveCaseDto(
      notes: json['notes'] as String?,
      expiresAt: json['expiresAt'] == null
          ? null
          : DateTime.parse(json['expiresAt'] as String),
    );

Map<String, dynamic> _$ApproveCaseDtoToJson(ApproveCaseDto instance) =>
    <String, dynamic>{
      'notes': instance.notes,
      'expiresAt': instance.expiresAt?.toIso8601String(),
    };
