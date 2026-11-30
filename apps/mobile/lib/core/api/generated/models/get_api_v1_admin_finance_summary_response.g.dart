// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_finance_summary_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminFinanceSummaryResponse
_$GetApiV1AdminFinanceSummaryResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminFinanceSummaryResponse(
      data: FinanceSummaryDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminFinanceSummaryResponseToJson(
  GetApiV1AdminFinanceSummaryResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
