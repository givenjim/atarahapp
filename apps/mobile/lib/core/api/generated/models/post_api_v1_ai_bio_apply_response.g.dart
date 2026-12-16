// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_ai_bio_apply_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AiBioApplyResponse _$PostApiV1AiBioApplyResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AiBioApplyResponse(
  data: AppliedBioDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AiBioApplyResponseToJson(
  PostApiV1AiBioApplyResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
