// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'membership_report_dto.dart';

part 'get_api_v1_admin_memberships_report_response.g.dart';

@JsonSerializable()
class GetApiV1AdminMembershipsReportResponse {
  const GetApiV1AdminMembershipsReportResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminMembershipsReportResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminMembershipsReportResponseFromJson(json);
  
  final MembershipReportDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminMembershipsReportResponseToJson(this);
}
