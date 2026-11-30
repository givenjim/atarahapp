// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_mentorship_bookings_id_reschedule_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MentorshipBookingsIdRescheduleResponse
_$PostApiV1MentorshipBookingsIdRescheduleResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1MentorshipBookingsIdRescheduleResponse(
  data: BookingDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1MentorshipBookingsIdRescheduleResponseToJson(
  PostApiV1MentorshipBookingsIdRescheduleResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
