// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'payout_report_dto.dart';

part 'get_api_v1_admin_mentorship_payouts_report_response.g.dart';

@JsonSerializable()
class GetApiV1AdminMentorshipPayoutsReportResponse {
  const GetApiV1AdminMentorshipPayoutsReportResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1AdminMentorshipPayoutsReportResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1AdminMentorshipPayoutsReportResponseFromJson(json);

  final PayoutReportDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1AdminMentorshipPayoutsReportResponseToJson(this);
}
