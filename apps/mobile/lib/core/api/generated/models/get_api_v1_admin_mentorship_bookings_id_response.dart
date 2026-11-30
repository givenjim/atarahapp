// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_booking_detail_dto.dart';

part 'get_api_v1_admin_mentorship_bookings_id_response.g.dart';

@JsonSerializable()
class GetApiV1AdminMentorshipBookingsIdResponse {
  const GetApiV1AdminMentorshipBookingsIdResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1AdminMentorshipBookingsIdResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1AdminMentorshipBookingsIdResponseFromJson(json);

  final AdminBookingDetailDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1AdminMentorshipBookingsIdResponseToJson(this);
}
