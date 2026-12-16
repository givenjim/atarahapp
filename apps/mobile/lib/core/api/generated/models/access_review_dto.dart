// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'access_review_row_dto.dart';
import 'access_review_summary_dto.dart';

part 'access_review_dto.g.dart';

@JsonSerializable()
class AccessReviewDto {
  const AccessReviewDto({
    required this.generatedAt,
    required this.period,
    required this.due,
    required this.staff,
    required this.summary,
    this.lastCompletedAt,
  });
  
  factory AccessReviewDto.fromJson(Map<String, Object?> json) => _$AccessReviewDtoFromJson(json);
  
  final DateTime generatedAt;
  final String period;
  final DateTime? lastCompletedAt;

  /// No completed review in the last 90 days.
  final bool due;
  final List<AccessReviewRowDto> staff;
  final AccessReviewSummaryDto summary;

  Map<String, Object?> toJson() => _$AccessReviewDtoToJson(this);
}
