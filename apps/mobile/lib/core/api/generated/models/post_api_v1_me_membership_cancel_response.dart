// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'membership_view_dto.dart';

part 'post_api_v1_me_membership_cancel_response.g.dart';

@JsonSerializable()
class PostApiV1MeMembershipCancelResponse {
  const PostApiV1MeMembershipCancelResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1MeMembershipCancelResponse.fromJson(Map<String, Object?> json) => _$PostApiV1MeMembershipCancelResponseFromJson(json);
  
  final MembershipViewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1MeMembershipCancelResponseToJson(this);
}
