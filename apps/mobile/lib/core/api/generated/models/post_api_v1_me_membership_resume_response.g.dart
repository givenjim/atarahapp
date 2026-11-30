// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_me_membership_resume_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MeMembershipResumeResponse
_$PostApiV1MeMembershipResumeResponseFromJson(Map<String, dynamic> json) =>
    PostApiV1MeMembershipResumeResponse(
      data: MembershipViewDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$PostApiV1MeMembershipResumeResponseToJson(
  PostApiV1MeMembershipResumeResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
