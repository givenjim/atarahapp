// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_ai_projects_id_apply_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AiProjectsIdApplyResponse _$PostApiV1AiProjectsIdApplyResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AiProjectsIdApplyResponse(
  data: AppliedProjectDescriptionDto.fromJson(
    json['data'] as Map<String, dynamic>,
  ),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AiProjectsIdApplyResponseToJson(
  PostApiV1AiProjectsIdApplyResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
