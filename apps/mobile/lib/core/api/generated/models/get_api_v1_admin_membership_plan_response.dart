// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'membership_plan_setting_dto.dart';

part 'get_api_v1_admin_membership_plan_response.g.dart';

@JsonSerializable()
class GetApiV1AdminMembershipPlanResponse {
  const GetApiV1AdminMembershipPlanResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminMembershipPlanResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminMembershipPlanResponseFromJson(json);
  
  final MembershipPlanSettingDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminMembershipPlanResponseToJson(this);
}
