// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_memberships_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminMembershipsIdResponse _$GetApiV1AdminMembershipsIdResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminMembershipsIdResponse(
  data: AdminMembershipDetailDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminMembershipsIdResponseToJson(
  GetApiV1AdminMembershipsIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
