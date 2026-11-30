// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_mentorship_bookings_id_no_show_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminMentorshipBookingsIdNoShowResponse
_$PostApiV1AdminMentorshipBookingsIdNoShowResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminMentorshipBookingsIdNoShowResponse(
  data: AdminBookingDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminMentorshipBookingsIdNoShowResponseToJson(
  PostApiV1AdminMentorshipBookingsIdNoShowResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
