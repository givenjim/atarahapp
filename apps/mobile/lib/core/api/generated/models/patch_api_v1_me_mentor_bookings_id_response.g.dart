// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'patch_api_v1_me_mentor_bookings_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PatchApiV1MeMentorBookingsIdResponse
_$PatchApiV1MeMentorBookingsIdResponseFromJson(Map<String, dynamic> json) =>
    PatchApiV1MeMentorBookingsIdResponse(
      data: MentorBookingDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$PatchApiV1MeMentorBookingsIdResponseToJson(
  PatchApiV1MeMentorBookingsIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
