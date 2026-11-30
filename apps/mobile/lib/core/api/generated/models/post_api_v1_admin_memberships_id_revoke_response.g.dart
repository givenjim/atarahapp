// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_memberships_id_revoke_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminMembershipsIdRevokeResponse
_$PostApiV1AdminMembershipsIdRevokeResponseFromJson(
  Map<String, dynamic> json,
) => PostApiV1AdminMembershipsIdRevokeResponse(
  data: AdminMembershipDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$PostApiV1AdminMembershipsIdRevokeResponseToJson(
  PostApiV1AdminMembershipsIdRevokeResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
