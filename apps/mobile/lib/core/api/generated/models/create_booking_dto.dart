// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'create_booking_dto.g.dart';

@JsonSerializable()
class CreateBookingDto {
  const CreateBookingDto({
    required this.mentorId,
    required this.sessionTypeId,
    required this.startsAt,
    this.objective,
    this.timeZone,
  });

  factory CreateBookingDto.fromJson(Map<String, Object?> json) =>
      _$CreateBookingDtoFromJson(json);

  /// The mentor profile id (`MentorCard.id`).
  final String mentorId;
  final String sessionTypeId;

  /// A slot start returned by `GET /mentors/{id}/slots`.
  final DateTime startsAt;

  /// What the member wants from the session.
  final String? objective;

  /// The member time zone, for labels.
  final String? timeZone;

  Map<String, Object?> toJson() => _$CreateBookingDtoToJson(this);
}
