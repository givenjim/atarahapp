// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'mentor_booking_dto.dart';

part 'patch_api_v1_me_mentor_bookings_id_response.g.dart';

@JsonSerializable()
class PatchApiV1MeMentorBookingsIdResponse {
  const PatchApiV1MeMentorBookingsIdResponse({
    required this.data,
    this.meta,
  });
  
  factory PatchApiV1MeMentorBookingsIdResponse.fromJson(Map<String, Object?> json) => _$PatchApiV1MeMentorBookingsIdResponseFromJson(json);
  
  final MentorBookingDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PatchApiV1MeMentorBookingsIdResponseToJson(this);
}
