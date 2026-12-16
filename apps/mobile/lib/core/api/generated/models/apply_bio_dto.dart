// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'apply_bio_dto.g.dart';

@JsonSerializable()
class ApplyBioDto {
  const ApplyBioDto({
    required this.text,
  });
  
  factory ApplyBioDto.fromJson(Map<String, Object?> json) => _$ApplyBioDtoFromJson(json);
  
  /// The suggestion, as the member left it.
  final String text;

  Map<String, Object?> toJson() => _$ApplyBioDtoToJson(this);
}
