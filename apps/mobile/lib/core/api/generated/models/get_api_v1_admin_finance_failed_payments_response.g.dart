// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_finance_failed_payments_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminFinanceFailedPaymentsResponse
_$GetApiV1AdminFinanceFailedPaymentsResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminFinanceFailedPaymentsResponse(
  data: (json['data'] as List<dynamic>)
      .map((e) => FailedPaymentDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminFinanceFailedPaymentsResponseToJson(
  GetApiV1AdminFinanceFailedPaymentsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
