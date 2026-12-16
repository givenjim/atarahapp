// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'count_view_dto.g.dart';

@JsonSerializable()
class CountViewDto {
  const CountViewDto({
    required this.label,
    required this.suppressed,
    this.count,
  });
  
  factory CountViewDto.fromJson(Map<String, Object?> json) => _$CountViewDtoFromJson(json);
  
  /// The number; null when it is 1 to 4 and must not be shown.
  final num? count;

  /// What to print: "128", "0" or "Fewer than 5".
  final String label;
  final bool suppressed;

  Map<String, Object?> toJson() => _$CountViewDtoToJson(this);
}
