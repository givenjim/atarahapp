// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'county_ref_dto.g.dart';

@JsonSerializable()
class CountyRefDto {
  const CountyRefDto({
    required this.id,
    required this.code,
    required this.name,
    required this.number,
  });
  
  factory CountyRefDto.fromJson(Map<String, Object?> json) => _$CountyRefDtoFromJson(json);
  
  final String id;
  final String code;
  final String name;
  final num number;

  Map<String, Object?> toJson() => _$CountyRefDtoToJson(this);
}
