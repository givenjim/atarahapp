// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_booking_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminBookingDto _$AdminBookingDtoFromJson(Map<String, dynamic> json) =>
    AdminBookingDto(
      id: json['id'] as String,
      status: BookingStatus.fromJson(json['status'] as String),
      mentee: AdminPersonDto.fromJson(json['mentee'] as Map<String, dynamic>),
      mentor: AdminPersonDto.fromJson(json['mentor'] as Map<String, dynamic>),
      sessionName: json['sessionName'] as String,
      startsAt: DateTime.parse(json['startsAt'] as String),
      endsAt: DateTime.parse(json['endsAt'] as String),
      totalMinor: json['totalMinor'] as num,
      currency: json['currency'] as String,
      createdAt: DateTime.parse(json['createdAt'] as String),
      refundMinor: json['refundMinor'] as num?,
    );

Map<String, dynamic> _$AdminBookingDtoToJson(AdminBookingDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'status': instance.status,
      'mentee': instance.mentee,
      'mentor': instance.mentor,
      'sessionName': instance.sessionName,
      'startsAt': instance.startsAt.toIso8601String(),
      'endsAt': instance.endsAt.toIso8601String(),
      'totalMinor': instance.totalMinor,
      'currency': instance.currency,
      'refundMinor': instance.refundMinor,
      'createdAt': instance.createdAt.toIso8601String(),
    };
