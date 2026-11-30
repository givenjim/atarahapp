// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'feedback_visibility.dart';

part 'admin_feedback_dto.g.dart';

@JsonSerializable()
class AdminFeedbackDto {
  const AdminFeedbackDto({
    required this.id,
    required this.bookingId,
    required this.menteeName,
    required this.mentorName,
    required this.rating,
    required this.visibility,
    required this.createdAt,
    this.comment,
    this.moderationNote,
  });

  factory AdminFeedbackDto.fromJson(Map<String, Object?> json) =>
      _$AdminFeedbackDtoFromJson(json);

  final String id;
  final String bookingId;
  final String menteeName;
  final String mentorName;
  final num rating;
  final String? comment;
  final FeedbackVisibility visibility;
  final String? moderationNote;
  final DateTime createdAt;

  Map<String, Object?> toJson() => _$AdminFeedbackDtoToJson(this);
}
