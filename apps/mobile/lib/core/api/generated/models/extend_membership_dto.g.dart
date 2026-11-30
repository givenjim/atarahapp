// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'extend_membership_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ExtendMembershipDto _$ExtendMembershipDtoFromJson(Map<String, dynamic> json) =>
    ExtendMembershipDto(
      reason: json['reason'] as String,
      days: json['days'] as num,
    );

Map<String, dynamic> _$ExtendMembershipDtoToJson(
  ExtendMembershipDto instance,
) => <String, dynamic>{'reason': instance.reason, 'days': instance.days};
