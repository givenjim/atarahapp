// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_ai_projects_id_describe_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AiProjectsIdDescribeResponse
_$PostApiV1AiProjectsIdDescribeResponseFromJson(Map<String, dynamic> json) =>
    PostApiV1AiProjectsIdDescribeResponse(
      data: ProjectSuggestionDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$PostApiV1AiProjectsIdDescribeResponseToJson(
  PostApiV1AiProjectsIdDescribeResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
