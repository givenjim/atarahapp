// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'booking_dto.dart';

part 'get_api_v1_mentorship_bookings_response.g.dart';

@JsonSerializable()
class GetApiV1MentorshipBookingsResponse {
  const GetApiV1MentorshipBookingsResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1MentorshipBookingsResponse.fromJson(Map<String, Object?> json) => _$GetApiV1MentorshipBookingsResponseFromJson(json);
  
  final List<BookingDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1MentorshipBookingsResponseToJson(this);
}
