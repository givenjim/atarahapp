// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'applied_project_description_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AppliedProjectDescriptionDto _$AppliedProjectDescriptionDtoFromJson(
  Map<String, dynamic> json,
) => AppliedProjectDescriptionDto(
  projectId: json['projectId'] as String,
  description: json['description'] as String,
  aiAssisted: json['aiAssisted'] as bool,
);

Map<String, dynamic> _$AppliedProjectDescriptionDtoToJson(
  AppliedProjectDescriptionDto instance,
) => <String, dynamic>{
  'projectId': instance.projectId,
  'description': instance.description,
  'aiAssisted': instance.aiAssisted,
};
