// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_verification_cases_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1VerificationCasesIdResponse
_$GetApiV1VerificationCasesIdResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1VerificationCasesIdResponse(
      data: CaseViewDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1VerificationCasesIdResponseToJson(
  GetApiV1VerificationCasesIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
