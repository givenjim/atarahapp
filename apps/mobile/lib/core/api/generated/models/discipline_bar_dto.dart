// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'count_view_dto.dart';

part 'discipline_bar_dto.g.dart';

@JsonSerializable()
class DisciplineBarDto {
  const DisciplineBarDto({
    required this.disciplineId,
    required this.name,
    required this.count,
    this.share,
  });
  
  factory DisciplineBarDto.fromJson(Map<String, Object?> json) => _$DisciplineBarDtoFromJson(json);
  
  final String disciplineId;
  final String name;
  final CountViewDto count;

  /// Bar width 0 to 1 relative to the largest visible discipline; null when suppressed.
  final num? share;

  Map<String, Object?> toJson() => _$DisciplineBarDtoToJson(this);
}
