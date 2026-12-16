// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'data_quality_item_dto.g.dart';

@JsonSerializable()
class DataQualityItemDto {
  const DataQualityItemDto({
    required this.id,
    required this.label,
    this.detail,
  });
  
  factory DataQualityItemDto.fromJson(Map<String, Object?> json) => _$DataQualityItemDtoFromJson(json);
  
  final String id;
  final String label;
  final String? detail;

  Map<String, Object?> toJson() => _$DataQualityItemDtoToJson(this);
}
