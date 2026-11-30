// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_mentorship_bookings_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1MentorshipBookingsIdResponse
_$GetApiV1MentorshipBookingsIdResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1MentorshipBookingsIdResponse(
      data: BookingDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1MentorshipBookingsIdResponseToJson(
  GetApiV1MentorshipBookingsIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
