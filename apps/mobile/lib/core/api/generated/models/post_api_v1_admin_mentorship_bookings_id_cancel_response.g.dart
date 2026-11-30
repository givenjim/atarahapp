// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_mentorship_bookings_id_cancel_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminMentorshipBookingsIdCancelResponse
_$PostApiV1AdminMentorshipBookingsIdCancelResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminMentorshipBookingsIdCancelResponse(
  data: AdminBookingDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminMentorshipBookingsIdCancelResponseToJson(
  PostApiV1AdminMentorshipBookingsIdCancelResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
