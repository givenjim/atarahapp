// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'booking_mentor_dto.dart';

part 'your_mentor_dto.g.dart';

@JsonSerializable()
class YourMentorDto {
  const YourMentorDto({
    required this.mentor,
    required this.sessionsTogether,
    required this.lastSessionAt,
  });

  factory YourMentorDto.fromJson(Map<String, Object?> json) =>
      _$YourMentorDtoFromJson(json);

  final BookingMentorDto mentor;
  final num sessionsTogether;
  final DateTime lastSessionAt;

  Map<String, Object?> toJson() => _$YourMentorDtoToJson(this);
}
