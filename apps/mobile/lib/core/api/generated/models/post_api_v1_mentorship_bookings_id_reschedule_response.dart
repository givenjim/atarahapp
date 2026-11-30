// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'booking_dto.dart';

part 'post_api_v1_mentorship_bookings_id_reschedule_response.g.dart';

@JsonSerializable()
class PostApiV1MentorshipBookingsIdRescheduleResponse {
  const PostApiV1MentorshipBookingsIdRescheduleResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1MentorshipBookingsIdRescheduleResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1MentorshipBookingsIdRescheduleResponseFromJson(json);

  final BookingDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1MentorshipBookingsIdRescheduleResponseToJson(this);
}
