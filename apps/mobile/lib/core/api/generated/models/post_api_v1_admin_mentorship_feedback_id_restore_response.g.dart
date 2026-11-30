// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_mentorship_feedback_id_restore_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminMentorshipFeedbackIdRestoreResponse
_$PostApiV1AdminMentorshipFeedbackIdRestoreResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminMentorshipFeedbackIdRestoreResponse(
  data: AdminFeedbackDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminMentorshipFeedbackIdRestoreResponseToJson(
  PostApiV1AdminMentorshipFeedbackIdRestoreResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
