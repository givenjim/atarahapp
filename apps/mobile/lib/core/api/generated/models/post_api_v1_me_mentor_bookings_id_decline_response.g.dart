// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_me_mentor_bookings_id_decline_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MeMentorBookingsIdDeclineResponse
_$PostApiV1MeMentorBookingsIdDeclineResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1MeMentorBookingsIdDeclineResponse(
  data: MentorBookingDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1MeMentorBookingsIdDeclineResponseToJson(
  PostApiV1MeMentorBookingsIdDeclineResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
