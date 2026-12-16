// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_membership_dto.dart';

part 'get_api_v1_admin_memberships_response.g.dart';

@JsonSerializable()
class GetApiV1AdminMembershipsResponse {
  const GetApiV1AdminMembershipsResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminMembershipsResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminMembershipsResponseFromJson(json);
  
  final List<AdminMembershipDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminMembershipsResponseToJson(this);
}
