// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_me_mentor_bookings_id_accept_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MeMentorBookingsIdAcceptResponse
_$PostApiV1MeMentorBookingsIdAcceptResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1MeMentorBookingsIdAcceptResponse(
  data: MentorBookingDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1MeMentorBookingsIdAcceptResponseToJson(
  PostApiV1MeMentorBookingsIdAcceptResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
