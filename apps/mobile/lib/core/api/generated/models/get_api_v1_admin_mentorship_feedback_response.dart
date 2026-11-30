// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_feedback_dto.dart';

part 'get_api_v1_admin_mentorship_feedback_response.g.dart';

@JsonSerializable()
class GetApiV1AdminMentorshipFeedbackResponse {
  const GetApiV1AdminMentorshipFeedbackResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1AdminMentorshipFeedbackResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1AdminMentorshipFeedbackResponseFromJson(json);

  final List<AdminFeedbackDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1AdminMentorshipFeedbackResponseToJson(this);
}
