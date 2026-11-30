// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_verification_cases_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminVerificationCasesResponse
_$GetApiV1AdminVerificationCasesResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminVerificationCasesResponse(
      data: (json['data'] as List<dynamic>)
          .map((e) => AdminCaseRowDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminVerificationCasesResponseToJson(
  GetApiV1AdminVerificationCasesResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
