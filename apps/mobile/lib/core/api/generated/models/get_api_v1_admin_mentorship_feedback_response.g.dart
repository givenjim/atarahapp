// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_mentorship_feedback_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminMentorshipFeedbackResponse
_$GetApiV1AdminMentorshipFeedbackResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminMentorshipFeedbackResponse(
      data: (json['data'] as List<dynamic>)
          .map((e) => AdminFeedbackDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminMentorshipFeedbackResponseToJson(
  GetApiV1AdminMentorshipFeedbackResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
