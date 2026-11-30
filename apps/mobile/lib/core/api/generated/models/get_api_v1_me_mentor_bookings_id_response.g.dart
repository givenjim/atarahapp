// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_me_mentor_bookings_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1MeMentorBookingsIdResponse _$GetApiV1MeMentorBookingsIdResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1MeMentorBookingsIdResponse(
  data: MentorBookingDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1MeMentorBookingsIdResponseToJson(
  GetApiV1MeMentorBookingsIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
