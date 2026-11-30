// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'mentor_booking_dto.dart';

part 'post_api_v1_me_mentor_bookings_id_decline_response.g.dart';

@JsonSerializable()
class PostApiV1MeMentorBookingsIdDeclineResponse {
  const PostApiV1MeMentorBookingsIdDeclineResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1MeMentorBookingsIdDeclineResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1MeMentorBookingsIdDeclineResponseFromJson(json);

  final MentorBookingDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1MeMentorBookingsIdDeclineResponseToJson(this);
}
