// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_booking_ledger_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminBookingLedgerDto _$AdminBookingLedgerDtoFromJson(
  Map<String, dynamic> json,
) => AdminBookingLedgerDto(
  id: json['id'] as String,
  type: json['type'] as String,
  grossMinor: json['grossMinor'] as num,
  platformFeeMinor: json['platformFeeMinor'] as num,
  netMinor: json['netMinor'] as num,
  createdAt: DateTime.parse(json['createdAt'] as String),
);

Map<String, dynamic> _$AdminBookingLedgerDtoToJson(
  AdminBookingLedgerDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type,
  'grossMinor': instance.grossMinor,
  'platformFeeMinor': instance.platformFeeMinor,
  'netMinor': instance.netMinor,
  'createdAt': instance.createdAt.toIso8601String(),
};
