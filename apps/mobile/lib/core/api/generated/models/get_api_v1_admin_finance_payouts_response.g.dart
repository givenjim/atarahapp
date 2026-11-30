// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_finance_payouts_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminFinancePayoutsResponse
_$GetApiV1AdminFinancePayoutsResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminFinancePayoutsResponse(
      data: PayoutReportDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminFinancePayoutsResponseToJson(
  GetApiV1AdminFinancePayoutsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
