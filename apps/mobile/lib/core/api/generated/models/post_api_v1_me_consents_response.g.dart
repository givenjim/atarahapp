// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_me_consents_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MeConsentsResponse _$PostApiV1MeConsentsResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1MeConsentsResponse(
  data: ConsentOverviewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1MeConsentsResponseToJson(
  PostApiV1MeConsentsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
