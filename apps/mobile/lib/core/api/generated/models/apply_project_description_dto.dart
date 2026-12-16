// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'apply_project_description_dto.g.dart';

@JsonSerializable()
class ApplyProjectDescriptionDto {
  const ApplyProjectDescriptionDto({
    required this.text,
  });
  
  factory ApplyProjectDescriptionDto.fromJson(Map<String, Object?> json) => _$ApplyProjectDescriptionDtoFromJson(json);
  
  final String text;

  Map<String, Object?> toJson() => _$ApplyProjectDescriptionDtoToJson(this);
}
