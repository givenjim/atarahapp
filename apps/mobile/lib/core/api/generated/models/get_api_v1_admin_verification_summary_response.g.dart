// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_verification_summary_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminVerificationSummaryResponse
_$GetApiV1AdminVerificationSummaryResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminVerificationSummaryResponse(
      data: AdminSummaryDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminVerificationSummaryResponseToJson(
  GetApiV1AdminVerificationSummaryResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
