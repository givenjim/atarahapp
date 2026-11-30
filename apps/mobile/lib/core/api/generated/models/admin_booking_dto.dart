// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_person_dto.dart';
import 'booking_status.dart';

part 'admin_booking_dto.g.dart';

@JsonSerializable()
class AdminBookingDto {
  const AdminBookingDto({
    required this.id,
    required this.status,
    required this.mentee,
    required this.mentor,
    required this.sessionName,
    required this.startsAt,
    required this.endsAt,
    required this.totalMinor,
    required this.currency,
    required this.createdAt,
    this.refundMinor,
  });

  factory AdminBookingDto.fromJson(Map<String, Object?> json) =>
      _$AdminBookingDtoFromJson(json);

  final String id;
  final BookingStatus status;
  final AdminPersonDto mentee;
  final AdminPersonDto mentor;
  final String sessionName;
  final DateTime startsAt;
  final DateTime endsAt;
  final num totalMinor;
  final String currency;
  final num? refundMinor;
  final DateTime createdAt;

  Map<String, Object?> toJson() => _$AdminBookingDtoToJson(this);
}
