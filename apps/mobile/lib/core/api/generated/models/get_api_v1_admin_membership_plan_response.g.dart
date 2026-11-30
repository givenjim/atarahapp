// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_membership_plan_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminMembershipPlanResponse
_$GetApiV1AdminMembershipPlanResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminMembershipPlanResponse(
      data: MembershipPlanSettingDto.fromJson(
        json['data'] as Map<String, dynamic>,
      ),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminMembershipPlanResponseToJson(
  GetApiV1AdminMembershipPlanResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
