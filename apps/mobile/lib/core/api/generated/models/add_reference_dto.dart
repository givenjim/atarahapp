// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'add_reference_dto.g.dart';

@JsonSerializable()
class AddReferenceDto {
  const AddReferenceDto({
    required this.name,
    required this.email,
    required this.relationship,
  });

  factory AddReferenceDto.fromJson(Map<String, Object?> json) =>
      _$AddReferenceDtoFromJson(json);

  final String name;
  final String email;
  final String relationship;

  Map<String, Object?> toJson() => _$AddReferenceDtoToJson(this);
}
