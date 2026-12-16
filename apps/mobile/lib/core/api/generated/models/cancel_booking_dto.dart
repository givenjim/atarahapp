// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'cancel_booking_dto.g.dart';

@JsonSerializable()
class CancelBookingDto {
  const CancelBookingDto({
    this.reason,
  });
  
  factory CancelBookingDto.fromJson(Map<String, Object?> json) => _$CancelBookingDtoFromJson(json);
  
  final String? reason;

  Map<String, Object?> toJson() => _$CancelBookingDtoToJson(this);
}
