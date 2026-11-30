// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_scholarships_id_reject_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminScholarshipsIdRejectResponse
_$PostApiV1AdminScholarshipsIdRejectResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminScholarshipsIdRejectResponse(
  data: AdminScholarshipDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminScholarshipsIdRejectResponseToJson(
  PostApiV1AdminScholarshipsIdRejectResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
