// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_ai_opportunities_id_prepare_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AiOpportunitiesIdPrepareResponse
_$PostApiV1AiOpportunitiesIdPrepareResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AiOpportunitiesIdPrepareResponse(
  data: PrepareResultDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AiOpportunitiesIdPrepareResponseToJson(
  PostApiV1AiOpportunitiesIdPrepareResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
