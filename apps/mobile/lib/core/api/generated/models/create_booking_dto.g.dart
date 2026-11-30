// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_booking_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateBookingDto _$CreateBookingDtoFromJson(Map<String, dynamic> json) =>
    CreateBookingDto(
      mentorId: json['mentorId'] as String,
      sessionTypeId: json['sessionTypeId'] as String,
      startsAt: DateTime.parse(json['startsAt'] as String),
      objective: json['objective'] as String?,
      timeZone: json['timeZone'] as String?,
    );

Map<String, dynamic> _$CreateBookingDtoToJson(CreateBookingDto instance) =>
    <String, dynamic>{
      'mentorId': instance.mentorId,
      'sessionTypeId': instance.sessionTypeId,
      'startsAt': instance.startsAt.toIso8601String(),
      'objective': instance.objective,
      'timeZone': instance.timeZone,
    };
