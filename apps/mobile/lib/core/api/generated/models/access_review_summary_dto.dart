// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'access_review_summary_dto.g.dart';

@JsonSerializable()
class AccessReviewSummaryDto {
  const AccessReviewSummaryDto({
    required this.staff,
    required this.flagged,
    required this.superAdmins,
  });
  
  factory AccessReviewSummaryDto.fromJson(Map<String, Object?> json) => _$AccessReviewSummaryDtoFromJson(json);
  
  final num staff;
  final num flagged;
  final num superAdmins;

  Map<String, Object?> toJson() => _$AccessReviewSummaryDtoToJson(this);
}
