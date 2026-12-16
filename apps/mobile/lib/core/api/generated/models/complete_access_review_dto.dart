// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'complete_access_review_dto.g.dart';

@JsonSerializable()
class CompleteAccessReviewDto {
  const CompleteAccessReviewDto({
    this.note,
  });
  
  factory CompleteAccessReviewDto.fromJson(Map<String, Object?> json) => _$CompleteAccessReviewDtoFromJson(json);
  
  final String? note;

  Map<String, Object?> toJson() => _$CompleteAccessReviewDtoToJson(this);
}
