// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_feedback_dto.dart';

part 'post_api_v1_admin_mentorship_feedback_id_restore_response.g.dart';

@JsonSerializable()
class PostApiV1AdminMentorshipFeedbackIdRestoreResponse {
  const PostApiV1AdminMentorshipFeedbackIdRestoreResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1AdminMentorshipFeedbackIdRestoreResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1AdminMentorshipFeedbackIdRestoreResponseFromJson(json);

  final AdminFeedbackDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1AdminMentorshipFeedbackIdRestoreResponseToJson(this);
}
