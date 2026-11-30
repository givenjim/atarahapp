// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_booking_dto.dart';

part 'get_api_v1_admin_mentorship_bookings_response.g.dart';

@JsonSerializable()
class GetApiV1AdminMentorshipBookingsResponse {
  const GetApiV1AdminMentorshipBookingsResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1AdminMentorshipBookingsResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1AdminMentorshipBookingsResponseFromJson(json);

  final List<AdminBookingDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1AdminMentorshipBookingsResponseToJson(this);
}
