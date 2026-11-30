// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_verification_references_token_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1VerificationReferencesTokenResponse
_$GetApiV1VerificationReferencesTokenResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1VerificationReferencesTokenResponse(
  data: ReferenceRequestDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1VerificationReferencesTokenResponseToJson(
  GetApiV1VerificationReferencesTokenResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
