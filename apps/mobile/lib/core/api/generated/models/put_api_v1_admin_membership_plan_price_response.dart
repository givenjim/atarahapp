// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'membership_plan_setting_dto.dart';

part 'put_api_v1_admin_membership_plan_price_response.g.dart';

@JsonSerializable()
class PutApiV1AdminMembershipPlanPriceResponse {
  const PutApiV1AdminMembershipPlanPriceResponse({
    required this.data,
    this.meta,
  });

  factory PutApiV1AdminMembershipPlanPriceResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PutApiV1AdminMembershipPlanPriceResponseFromJson(json);

  final MembershipPlanSettingDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PutApiV1AdminMembershipPlanPriceResponseToJson(this);
}
