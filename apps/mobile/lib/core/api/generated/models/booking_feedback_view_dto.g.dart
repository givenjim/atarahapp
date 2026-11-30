// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'booking_feedback_view_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BookingFeedbackViewDto _$BookingFeedbackViewDtoFromJson(
  Map<String, dynamic> json,
) => BookingFeedbackViewDto(
  rating: json['rating'] as num,
  comment: json['comment'] as String?,
);

Map<String, dynamic> _$BookingFeedbackViewDtoToJson(
  BookingFeedbackViewDto instance,
) => <String, dynamic>{'rating': instance.rating, 'comment': instance.comment};
