// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_admin_memberships_grant_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1AdminMembershipsGrantResponse
_$PostApiV1AdminMembershipsGrantResponseFromJson(Map<String, dynamic> json) =>
    PostApiV1AdminMembershipsGrantResponse(
      data: AdminMembershipDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$PostApiV1AdminMembershipsGrantResponseToJson(
  PostApiV1AdminMembershipsGrantResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
