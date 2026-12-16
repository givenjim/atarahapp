// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'data_quality_item_dto.dart';

part 'data_quality_check_dto.g.dart';

@JsonSerializable()
class DataQualityCheckDto {
  const DataQualityCheckDto({
    required this.key,
    required this.title,
    required this.count,
    required this.items,
  });
  
  factory DataQualityCheckDto.fromJson(Map<String, Object?> json) => _$DataQualityCheckDtoFromJson(json);
  
  final String key;
  final String title;
  final num count;

  /// Up to 25 examples.
  final List<DataQualityItemDto> items;

  Map<String, Object?> toJson() => _$DataQualityCheckDtoToJson(this);
}
