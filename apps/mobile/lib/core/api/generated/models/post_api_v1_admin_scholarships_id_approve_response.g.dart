// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_scholarships_id_approve_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminScholarshipsIdApproveResponse
_$PostApiV1AdminScholarshipsIdApproveResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminScholarshipsIdApproveResponse(
  data: AdminScholarshipDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminScholarshipsIdApproveResponseToJson(
  PostApiV1AdminScholarshipsIdApproveResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
