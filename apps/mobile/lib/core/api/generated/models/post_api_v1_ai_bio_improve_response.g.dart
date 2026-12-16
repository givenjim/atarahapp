// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_ai_bio_improve_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AiBioImproveResponse _$PostApiV1AiBioImproveResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AiBioImproveResponse(
  data: BioSuggestionDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AiBioImproveResponseToJson(
  PostApiV1AiBioImproveResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
