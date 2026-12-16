// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'set_meeting_link_dto.g.dart';

@JsonSerializable()
class SetMeetingLinkDto {
  const SetMeetingLinkDto({
    this.meetingLink,
  });
  
  factory SetMeetingLinkDto.fromJson(Map<String, Object?> json) => _$SetMeetingLinkDtoFromJson(json);
  
  /// https link for this session. Null clears it (the profile default is not used again).
  final dynamic meetingLink;

  Map<String, Object?> toJson() => _$SetMeetingLinkDtoToJson(this);
}
