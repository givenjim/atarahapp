// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'booking_mentor_dto.g.dart';

@JsonSerializable()
class BookingMentorDto {
  const BookingMentorDto({
    required this.id,
    required this.userId,
    required this.name,
    required this.headline,
    this.avatarUrl,
  });

  factory BookingMentorDto.fromJson(Map<String, Object?> json) =>
      _$BookingMentorDtoFromJson(json);

  final String id;
  final String userId;
  final String name;
  final String? avatarUrl;
  final String headline;

  Map<String, Object?> toJson() => _$BookingMentorDtoToJson(this);
}
