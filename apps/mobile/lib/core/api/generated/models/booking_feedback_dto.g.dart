// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'booking_feedback_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BookingFeedbackDto _$BookingFeedbackDtoFromJson(Map<String, dynamic> json) =>
    BookingFeedbackDto(
      rating: json['rating'] as num,
      comment: json['comment'] as String?,
    );

Map<String, dynamic> _$BookingFeedbackDtoToJson(BookingFeedbackDto instance) =>
    <String, dynamic>{'rating': instance.rating, 'comment': instance.comment};
