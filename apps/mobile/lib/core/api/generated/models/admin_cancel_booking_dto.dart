// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'admin_cancel_booking_dto.g.dart';

@JsonSerializable()
class AdminCancelBookingDto {
  const AdminCancelBookingDto({
    required this.reason,
  });
  
  factory AdminCancelBookingDto.fromJson(Map<String, Object?> json) => _$AdminCancelBookingDtoFromJson(json);
  
  final String reason;

  Map<String, Object?> toJson() => _$AdminCancelBookingDtoToJson(this);
}
