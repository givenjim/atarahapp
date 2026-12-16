// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_ai_learn_next_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AiLearnNextResponse _$PostApiV1AiLearnNextResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AiLearnNextResponse(
  data: LearnNextDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AiLearnNextResponseToJson(
  PostApiV1AiLearnNextResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
