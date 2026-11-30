// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'mentor_booking_dto.dart';

part 'post_api_v1_me_mentor_bookings_id_accept_response.g.dart';

@JsonSerializable()
class PostApiV1MeMentorBookingsIdAcceptResponse {
  const PostApiV1MeMentorBookingsIdAcceptResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1MeMentorBookingsIdAcceptResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1MeMentorBookingsIdAcceptResponseFromJson(json);

  final MentorBookingDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1MeMentorBookingsIdAcceptResponseToJson(this);
}
