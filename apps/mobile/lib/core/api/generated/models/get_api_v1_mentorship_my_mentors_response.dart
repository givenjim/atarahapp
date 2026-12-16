// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'your_mentor_dto.dart';

part 'get_api_v1_mentorship_my_mentors_response.g.dart';

@JsonSerializable()
class GetApiV1MentorshipMyMentorsResponse {
  const GetApiV1MentorshipMyMentorsResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1MentorshipMyMentorsResponse.fromJson(Map<String, Object?> json) => _$GetApiV1MentorshipMyMentorsResponseFromJson(json);
  
  final List<YourMentorDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1MentorshipMyMentorsResponseToJson(this);
}
