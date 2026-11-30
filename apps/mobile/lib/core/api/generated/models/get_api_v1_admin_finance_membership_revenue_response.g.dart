// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_finance_membership_revenue_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminFinanceMembershipRevenueResponse
_$GetApiV1AdminFinanceMembershipRevenueResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminFinanceMembershipRevenueResponse(
  data: MembershipRevenueDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminFinanceMembershipRevenueResponseToJson(
  GetApiV1AdminFinanceMembershipRevenueResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
