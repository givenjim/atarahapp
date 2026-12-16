// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'booking_feedback_dto.g.dart';

@JsonSerializable()
class BookingFeedbackDto {
  const BookingFeedbackDto({
    required this.rating,
    this.comment,
  });
  
  factory BookingFeedbackDto.fromJson(Map<String, Object?> json) => _$BookingFeedbackDtoFromJson(json);
  
  final num rating;
  final String? comment;

  Map<String, Object?> toJson() => _$BookingFeedbackDtoToJson(this);
}
