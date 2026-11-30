// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_finance_mentorship_earnings_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminFinanceMentorshipEarningsResponse
_$GetApiV1AdminFinanceMentorshipEarningsResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminFinanceMentorshipEarningsResponse(
  data: MentorshipEarningsDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminFinanceMentorshipEarningsResponseToJson(
  GetApiV1AdminFinanceMentorshipEarningsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
