// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'membership_view_dto.dart';

part 'post_api_v1_me_membership_resume_response.g.dart';

@JsonSerializable()
class PostApiV1MeMembershipResumeResponse {
  const PostApiV1MeMembershipResumeResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1MeMembershipResumeResponse.fromJson(Map<String, Object?> json) => _$PostApiV1MeMembershipResumeResponseFromJson(json);
  
  final MembershipViewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1MeMembershipResumeResponseToJson(this);
}
