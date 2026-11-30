// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_mentorship_bookings_id_cancel_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MentorshipBookingsIdCancelResponse
_$PostApiV1MentorshipBookingsIdCancelResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1MentorshipBookingsIdCancelResponse(
  data: BookingDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1MentorshipBookingsIdCancelResponseToJson(
  PostApiV1MentorshipBookingsIdCancelResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
