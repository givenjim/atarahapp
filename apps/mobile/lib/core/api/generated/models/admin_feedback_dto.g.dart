// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feedback_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedbackDto _$AdminFeedbackDtoFromJson(Map<String, dynamic> json) =>
    AdminFeedbackDto(
      id: json['id'] as String,
      bookingId: json['bookingId'] as String,
      menteeName: json['menteeName'] as String,
      mentorName: json['mentorName'] as String,
      rating: json['rating'] as num,
      visibility: FeedbackVisibility.fromJson(json['visibility'] as String),
      createdAt: DateTime.parse(json['createdAt'] as String),
      comment: json['comment'] as String?,
      moderationNote: json['moderationNote'] as String?,
    );

Map<String, dynamic> _$AdminFeedbackDtoToJson(AdminFeedbackDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'bookingId': instance.bookingId,
      'menteeName': instance.menteeName,
      'mentorName': instance.mentorName,
      'rating': instance.rating,
      'comment': instance.comment,
      'visibility': instance.visibility,
      'moderationNote': instance.moderationNote,
      'createdAt': instance.createdAt.toIso8601String(),
    };
