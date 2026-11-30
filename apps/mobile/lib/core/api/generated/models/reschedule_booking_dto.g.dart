// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reschedule_booking_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RescheduleBookingDto _$RescheduleBookingDtoFromJson(
  Map<String, dynamic> json,
) => RescheduleBookingDto(startsAt: DateTime.parse(json['startsAt'] as String));

Map<String, dynamic> _$RescheduleBookingDtoToJson(
  RescheduleBookingDto instance,
) => <String, dynamic>{'startsAt': instance.startsAt.toIso8601String()};
