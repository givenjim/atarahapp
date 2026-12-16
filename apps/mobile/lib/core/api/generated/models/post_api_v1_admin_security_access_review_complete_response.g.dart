// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_security_access_review_complete_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminSecurityAccessReviewCompleteResponse
_$PostApiV1AdminSecurityAccessReviewCompleteResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminSecurityAccessReviewCompleteResponse(
  data: AccessReviewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminSecurityAccessReviewCompleteResponseToJson(
  PostApiV1AdminSecurityAccessReviewCompleteResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
