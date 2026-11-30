// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_mentorship_bookings_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminMentorshipBookingsResponse
_$GetApiV1AdminMentorshipBookingsResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminMentorshipBookingsResponse(
      data: (json['data'] as List<dynamic>)
          .map((e) => AdminBookingDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminMentorshipBookingsResponseToJson(
  GetApiV1AdminMentorshipBookingsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
