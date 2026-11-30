// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'booking_mentor_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BookingMentorDto _$BookingMentorDtoFromJson(Map<String, dynamic> json) =>
    BookingMentorDto(
      id: json['id'] as String,
      userId: json['userId'] as String,
      name: json['name'] as String,
      headline: json['headline'] as String,
      avatarUrl: json['avatarUrl'] as String?,
    );

Map<String, dynamic> _$BookingMentorDtoToJson(BookingMentorDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'userId': instance.userId,
      'name': instance.name,
      'avatarUrl': instance.avatarUrl,
      'headline': instance.headline,
    };
