// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_verification_cases_id_uploads_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1VerificationCasesIdUploadsResponse
_$PostApiV1VerificationCasesIdUploadsResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1VerificationCasesIdUploadsResponse(
  data: UploadTicketDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1VerificationCasesIdUploadsResponseToJson(
  PostApiV1VerificationCasesIdUploadsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
