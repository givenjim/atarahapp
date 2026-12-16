// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'cancel_preview_dto.g.dart';

@JsonSerializable()
class CancelPreviewDto {
  const CancelPreviewDto({
    required this.percent,
    required this.amountMinor,
  });
  
  factory CancelPreviewDto.fromJson(Map<String, Object?> json) => _$CancelPreviewDtoFromJson(json);
  
  final num percent;

  /// Minor units.
  final num amountMinor;

  Map<String, Object?> toJson() => _$CancelPreviewDtoToJson(this);
}
