// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'membership_revenue_dto.dart';

part 'get_api_v1_admin_finance_membership_revenue_response.g.dart';

@JsonSerializable()
class GetApiV1AdminFinanceMembershipRevenueResponse {
  const GetApiV1AdminFinanceMembershipRevenueResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1AdminFinanceMembershipRevenueResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1AdminFinanceMembershipRevenueResponseFromJson(json);

  final MembershipRevenueDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1AdminFinanceMembershipRevenueResponseToJson(this);
}
