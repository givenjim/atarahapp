// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'admin_booking_ledger_dto.g.dart';

@JsonSerializable()
class AdminBookingLedgerDto {
  const AdminBookingLedgerDto({
    required this.id,
    required this.type,
    required this.grossMinor,
    required this.platformFeeMinor,
    required this.netMinor,
    required this.createdAt,
  });

  factory AdminBookingLedgerDto.fromJson(Map<String, Object?> json) =>
      _$AdminBookingLedgerDtoFromJson(json);

  final String id;
  final String type;
  final num grossMinor;
  final num platformFeeMinor;
  final num netMinor;
  final DateTime createdAt;

  Map<String, Object?> toJson() => _$AdminBookingLedgerDtoToJson(this);
}
