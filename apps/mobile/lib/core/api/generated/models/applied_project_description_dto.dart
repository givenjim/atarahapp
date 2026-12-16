// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'applied_project_description_dto.g.dart';

@JsonSerializable()
class AppliedProjectDescriptionDto {
  const AppliedProjectDescriptionDto({
    required this.projectId,
    required this.description,
    required this.aiAssisted,
  });
  
  factory AppliedProjectDescriptionDto.fromJson(Map<String, Object?> json) => _$AppliedProjectDescriptionDtoFromJson(json);
  
  final String projectId;
  final String description;
  final bool aiAssisted;

  Map<String, Object?> toJson() => _$AppliedProjectDescriptionDtoToJson(this);
}
