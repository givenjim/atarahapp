// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_mentorship_bookings_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminMentorshipBookingsIdResponse
_$GetApiV1AdminMentorshipBookingsIdResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminMentorshipBookingsIdResponse(
  data: AdminBookingDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminMentorshipBookingsIdResponseToJson(
  GetApiV1AdminMentorshipBookingsIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
