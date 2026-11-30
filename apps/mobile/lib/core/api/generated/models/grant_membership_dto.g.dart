// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'grant_membership_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GrantMembershipDto _$GrantMembershipDtoFromJson(Map<String, dynamic> json) =>
    GrantMembershipDto(
      userId: json['userId'] as String,
      months: json['months'] as num,
      reason: json['reason'] as String,
      source: json['source'] == null
          ? GrantMembershipDtoSource.adminGrant
          : GrantMembershipDtoSource.fromJson(json['source'] as String),
    );

Map<String, dynamic> _$GrantMembershipDtoToJson(GrantMembershipDto instance) =>
    <String, dynamic>{
      'userId': instance.userId,
      'months': instance.months,
      'source': instance.source,
      'reason': instance.reason,
    };
