// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'put_api_v1_admin_membership_plan_price_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PutApiV1AdminMembershipPlanPriceResponse
_$PutApiV1AdminMembershipPlanPriceResponseFromJson(Map<String, dynamic> json) =>
    PutApiV1AdminMembershipPlanPriceResponse(
      data: MembershipPlanSettingDto.fromJson(
        json['data'] as Map<String, dynamic>,
      ),
      meta: json['meta'],
    );

Map<String, dynamic> _$PutApiV1AdminMembershipPlanPriceResponseToJson(
  PutApiV1AdminMembershipPlanPriceResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
