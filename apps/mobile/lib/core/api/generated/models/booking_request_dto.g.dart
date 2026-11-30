// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'booking_request_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BookingRequestDto _$BookingRequestDtoFromJson(Map<String, dynamic> json) =>
    BookingRequestDto(
      id: json['id'] as String,
      status: BookingStatus.fromJson(json['status'] as String),
      menteeName: json['menteeName'] as String,
      sessionName: json['sessionName'] as String,
      durationMinutes: json['durationMinutes'] as num,
      startsAt: DateTime.parse(json['startsAt'] as String),
      endsAt: DateTime.parse(json['endsAt'] as String),
      accepted: json['accepted'] as bool,
      priceMinor: json['priceMinor'] as num,
      currency: json['currency'] as String,
      canCancel: json['canCancel'] as bool,
      menteeAvatarUrl: json['menteeAvatarUrl'] as String?,
      objective: json['objective'] as String?,
      meetingLink: json['meetingLink'] as String?,
    );

Map<String, dynamic> _$BookingRequestDtoToJson(BookingRequestDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'status': instance.status,
      'menteeName': instance.menteeName,
      'menteeAvatarUrl': instance.menteeAvatarUrl,
      'sessionName': instance.sessionName,
      'durationMinutes': instance.durationMinutes,
      'startsAt': instance.startsAt.toIso8601String(),
      'endsAt': instance.endsAt.toIso8601String(),
      'objective': instance.objective,
      'meetingLink': instance.meetingLink,
      'accepted': instance.accepted,
      'priceMinor': instance.priceMinor,
      'currency': instance.currency,
      'canCancel': instance.canCancel,
    };
