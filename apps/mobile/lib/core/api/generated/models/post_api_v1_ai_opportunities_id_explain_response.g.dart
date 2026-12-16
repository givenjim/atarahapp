// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_ai_opportunities_id_explain_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AiOpportunitiesIdExplainResponse
_$PostApiV1AiOpportunitiesIdExplainResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AiOpportunitiesIdExplainResponse(
  data: OppExplanationDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AiOpportunitiesIdExplainResponseToJson(
  PostApiV1AiOpportunitiesIdExplainResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
