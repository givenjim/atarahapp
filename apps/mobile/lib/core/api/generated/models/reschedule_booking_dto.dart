// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'reschedule_booking_dto.g.dart';

@JsonSerializable()
class RescheduleBookingDto {
  const RescheduleBookingDto({
    required this.startsAt,
  });
  
  factory RescheduleBookingDto.fromJson(Map<String, Object?> json) => _$RescheduleBookingDtoFromJson(json);
  
  final DateTime startsAt;

  Map<String, Object?> toJson() => _$RescheduleBookingDtoToJson(this);
}
