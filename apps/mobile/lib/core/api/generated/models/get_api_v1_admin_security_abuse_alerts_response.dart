// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'abuse_alert_dto.dart';

part 'get_api_v1_admin_security_abuse_alerts_response.g.dart';

@JsonSerializable()
class GetApiV1AdminSecurityAbuseAlertsResponse {
  const GetApiV1AdminSecurityAbuseAlertsResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminSecurityAbuseAlertsResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminSecurityAbuseAlertsResponseFromJson(json);
  
  final List<AbuseAlertDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminSecurityAbuseAlertsResponseToJson(this);
}
