// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_me_membership_cancel_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MeMembershipCancelResponse
_$PostApiV1MeMembershipCancelResponseFromJson(Map<String, dynamic> json) =>
    PostApiV1MeMembershipCancelResponse(
      data: MembershipViewDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$PostApiV1MeMembershipCancelResponseToJson(
  PostApiV1MeMembershipCancelResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
