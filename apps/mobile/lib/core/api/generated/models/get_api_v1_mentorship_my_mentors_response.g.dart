// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_mentorship_my_mentors_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1MentorshipMyMentorsResponse
_$GetApiV1MentorshipMyMentorsResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1MentorshipMyMentorsResponse(
      data: (json['data'] as List<dynamic>)
          .map((e) => YourMentorDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1MentorshipMyMentorsResponseToJson(
  GetApiV1MentorshipMyMentorsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
