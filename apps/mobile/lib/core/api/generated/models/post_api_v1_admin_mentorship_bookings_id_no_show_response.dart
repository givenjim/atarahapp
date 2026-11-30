// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_booking_detail_dto.dart';

part 'post_api_v1_admin_mentorship_bookings_id_no_show_response.g.dart';

@JsonSerializable()
class PostApiV1AdminMentorshipBookingsIdNoShowResponse {
  const PostApiV1AdminMentorshipBookingsIdNoShowResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1AdminMentorshipBookingsIdNoShowResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1AdminMentorshipBookingsIdNoShowResponseFromJson(json);

  final AdminBookingDetailDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1AdminMentorshipBookingsIdNoShowResponseToJson(this);
}
