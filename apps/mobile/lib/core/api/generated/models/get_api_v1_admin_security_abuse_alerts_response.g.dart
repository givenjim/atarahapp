// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_security_abuse_alerts_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminSecurityAbuseAlertsResponse
_$GetApiV1AdminSecurityAbuseAlertsResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminSecurityAbuseAlertsResponse(
      data: (json['data'] as List<dynamic>)
          .map((e) => AbuseAlertDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminSecurityAbuseAlertsResponseToJson(
  GetApiV1AdminSecurityAbuseAlertsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
