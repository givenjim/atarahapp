// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_verification_cases_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminVerificationCasesIdResponse
_$GetApiV1AdminVerificationCasesIdResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminVerificationCasesIdResponse(
      data: AdminCaseDetailDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminVerificationCasesIdResponseToJson(
  GetApiV1AdminVerificationCasesIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
