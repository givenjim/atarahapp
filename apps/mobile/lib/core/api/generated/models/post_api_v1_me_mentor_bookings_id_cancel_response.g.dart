// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_me_mentor_bookings_id_cancel_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MeMentorBookingsIdCancelResponse
_$PostApiV1MeMentorBookingsIdCancelResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1MeMentorBookingsIdCancelResponse(
  data: MentorBookingDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1MeMentorBookingsIdCancelResponseToJson(
  PostApiV1MeMentorBookingsIdCancelResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
