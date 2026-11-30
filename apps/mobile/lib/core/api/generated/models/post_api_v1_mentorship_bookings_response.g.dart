// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_mentorship_bookings_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MentorshipBookingsResponse
_$PostApiV1MentorshipBookingsResponseFromJson(Map<String, dynamic> json) =>
    PostApiV1MentorshipBookingsResponse(
      data: BookingDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$PostApiV1MentorshipBookingsResponseToJson(
  PostApiV1MentorshipBookingsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
