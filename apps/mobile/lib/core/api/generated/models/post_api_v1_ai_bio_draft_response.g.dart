// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_ai_bio_draft_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AiBioDraftResponse _$PostApiV1AiBioDraftResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AiBioDraftResponse(
  data: BioSuggestionDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AiBioDraftResponseToJson(
  PostApiV1AiBioDraftResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
