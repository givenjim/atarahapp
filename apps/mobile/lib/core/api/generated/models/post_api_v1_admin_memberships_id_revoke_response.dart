// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_membership_dto.dart';

part 'post_api_v1_admin_memberships_id_revoke_response.g.dart';

@JsonSerializable()
class PostApiV1AdminMembershipsIdRevokeResponse {
  const PostApiV1AdminMembershipsIdRevokeResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1AdminMembershipsIdRevokeResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1AdminMembershipsIdRevokeResponseFromJson(json);

  final AdminMembershipDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1AdminMembershipsIdRevokeResponseToJson(this);
}
