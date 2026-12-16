// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'booking_dto.dart';

part 'get_api_v1_mentorship_bookings_id_response.g.dart';

@JsonSerializable()
class GetApiV1MentorshipBookingsIdResponse {
  const GetApiV1MentorshipBookingsIdResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1MentorshipBookingsIdResponse.fromJson(Map<String, Object?> json) => _$GetApiV1MentorshipBookingsIdResponseFromJson(json);
  
  final BookingDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1MentorshipBookingsIdResponseToJson(this);
}
