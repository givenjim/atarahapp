// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'your_mentor_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

YourMentorDto _$YourMentorDtoFromJson(Map<String, dynamic> json) =>
    YourMentorDto(
      mentor: BookingMentorDto.fromJson(json['mentor'] as Map<String, dynamic>),
      sessionsTogether: json['sessionsTogether'] as num,
      lastSessionAt: DateTime.parse(json['lastSessionAt'] as String),
    );

Map<String, dynamic> _$YourMentorDtoToJson(YourMentorDto instance) =>
    <String, dynamic>{
      'mentor': instance.mentor,
      'sessionsTogether': instance.sessionsTogether,
      'lastSessionAt': instance.lastSessionAt.toIso8601String(),
    };
