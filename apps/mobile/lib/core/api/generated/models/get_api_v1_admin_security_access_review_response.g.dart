// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_security_access_review_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminSecurityAccessReviewResponse
_$GetApiV1AdminSecurityAccessReviewResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminSecurityAccessReviewResponse(
  data: AccessReviewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminSecurityAccessReviewResponseToJson(
  GetApiV1AdminSecurityAccessReviewResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
