// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'booking_status.dart';

part 'mentor_booking_dto.g.dart';

@JsonSerializable()
class MentorBookingDto {
  const MentorBookingDto({
    required this.id,
    required this.status,
    required this.menteeName,
    required this.sessionName,
    required this.durationMinutes,
    required this.startsAt,
    required this.endsAt,
    required this.accepted,
    required this.priceMinor,
    required this.currency,
    required this.canCancel,
    this.menteeAvatarUrl,
    this.objective,
    this.meetingLink,
  });

  factory MentorBookingDto.fromJson(Map<String, Object?> json) =>
      _$MentorBookingDtoFromJson(json);

  final String id;
  final BookingStatus status;
  final String menteeName;
  final String? menteeAvatarUrl;
  final String sessionName;
  final num durationMinutes;
  final DateTime startsAt;
  final DateTime endsAt;
  final String? objective;
  final String? meetingLink;

  /// The mentor has accepted (acknowledged) the booking.
  final bool accepted;
  final num priceMinor;
  final String currency;
  final bool canCancel;

  Map<String, Object?> toJson() => _$MentorBookingDtoToJson(this);
}
