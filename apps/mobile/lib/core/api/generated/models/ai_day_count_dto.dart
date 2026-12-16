// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'ai_day_count_dto.g.dart';

@JsonSerializable()
class AiDayCountDto {
  const AiDayCountDto({
    required this.date,
    required this.count,
  });
  
  factory AiDayCountDto.fromJson(Map<String, Object?> json) => _$AiDayCountDtoFromJson(json);
  
  /// Nairobi calendar day, YYYY-MM-DD.
  final String date;
  final num count;

  Map<String, Object?> toJson() => _$AiDayCountDtoToJson(this);
}
