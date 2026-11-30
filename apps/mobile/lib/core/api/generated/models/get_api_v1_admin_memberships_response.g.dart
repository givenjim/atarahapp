// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_memberships_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminMembershipsResponse _$GetApiV1AdminMembershipsResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminMembershipsResponse(
  data: (json['data'] as List<dynamic>)
      .map((e) => AdminMembershipDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminMembershipsResponseToJson(
  GetApiV1AdminMembershipsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
