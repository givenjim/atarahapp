// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_memberships_report_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminMembershipsReportResponse
_$GetApiV1AdminMembershipsReportResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminMembershipsReportResponse(
      data: MembershipReportDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminMembershipsReportResponseToJson(
  GetApiV1AdminMembershipsReportResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
