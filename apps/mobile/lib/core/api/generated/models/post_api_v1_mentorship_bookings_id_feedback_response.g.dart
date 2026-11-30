// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_mentorship_bookings_id_feedback_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MentorshipBookingsIdFeedbackResponse
_$PostApiV1MentorshipBookingsIdFeedbackResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1MentorshipBookingsIdFeedbackResponse(
  data: BookingDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1MentorshipBookingsIdFeedbackResponseToJson(
  PostApiV1MentorshipBookingsIdFeedbackResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
