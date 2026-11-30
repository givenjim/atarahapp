// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_memberships_id_extend_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminMembershipsIdExtendResponse
_$PostApiV1AdminMembershipsIdExtendResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminMembershipsIdExtendResponse(
  data: AdminMembershipDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminMembershipsIdExtendResponseToJson(
  PostApiV1AdminMembershipsIdExtendResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
