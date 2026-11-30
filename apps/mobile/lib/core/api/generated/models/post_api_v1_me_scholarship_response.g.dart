// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_me_scholarship_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MeScholarshipResponse _$PostApiV1MeScholarshipResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1MeScholarshipResponse(
  data: ScholarshipApplicationDto.fromJson(
    json['data'] as Map<String, dynamic>,
  ),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1MeScholarshipResponseToJson(
  PostApiV1MeScholarshipResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
