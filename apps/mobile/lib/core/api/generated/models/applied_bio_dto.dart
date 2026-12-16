// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'applied_bio_dto.g.dart';

@JsonSerializable()
class AppliedBioDto {
  const AppliedBioDto({
    required this.bio,
    required this.aiAssisted,
  });
  
  factory AppliedBioDto.fromJson(Map<String, Object?> json) => _$AppliedBioDtoFromJson(json);
  
  final String bio;
  final bool aiAssisted;

  Map<String, Object?> toJson() => _$AppliedBioDtoToJson(this);
}
