// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_mentorship_bookings_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1MentorshipBookingsResponse _$GetApiV1MentorshipBookingsResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1MentorshipBookingsResponse(
  data: (json['data'] as List<dynamic>)
      .map((e) => BookingDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1MentorshipBookingsResponseToJson(
  GetApiV1MentorshipBookingsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
