// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_mentorship_payouts_report_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminMentorshipPayoutsReportResponse
_$GetApiV1AdminMentorshipPayoutsReportResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminMentorshipPayoutsReportResponse(
  data: PayoutReportDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminMentorshipPayoutsReportResponseToJson(
  GetApiV1AdminMentorshipPayoutsReportResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
