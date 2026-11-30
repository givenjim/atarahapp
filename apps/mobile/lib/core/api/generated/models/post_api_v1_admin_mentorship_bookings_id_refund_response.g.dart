// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_mentorship_bookings_id_refund_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminMentorshipBookingsIdRefundResponse
_$PostApiV1AdminMentorshipBookingsIdRefundResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminMentorshipBookingsIdRefundResponse(
  data: AdminBookingDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminMentorshipBookingsIdRefundResponseToJson(
  PostApiV1AdminMentorshipBookingsIdRefundResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
