// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_feedback_dto.dart';

part 'post_api_v1_admin_mentorship_feedback_id_hide_response.g.dart';

@JsonSerializable()
class PostApiV1AdminMentorshipFeedbackIdHideResponse {
  const PostApiV1AdminMentorshipFeedbackIdHideResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1AdminMentorshipFeedbackIdHideResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1AdminMentorshipFeedbackIdHideResponseFromJson(json);

  final AdminFeedbackDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1AdminMentorshipFeedbackIdHideResponseToJson(this);
}
