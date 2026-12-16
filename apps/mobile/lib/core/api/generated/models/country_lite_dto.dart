// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'country_lite_dto.g.dart';

@JsonSerializable()
class CountryLiteDto {
  const CountryLiteDto({
    required this.code,
    required this.name,
  });
  
  factory CountryLiteDto.fromJson(Map<String, Object?> json) => _$CountryLiteDtoFromJson(json);
  
  final String code;
  final String name;

  Map<String, Object?> toJson() => _$CountryLiteDtoToJson(this);
}
