// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_membership_detail_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminMembershipDetailDto _$AdminMembershipDetailDtoFromJson(
  Map<String, dynamic> json,
) => AdminMembershipDetailDto(
  id: json['id'] as String,
  userId: json['userId'] as String,
  memberName: json['memberName'] as String,
  status: AdminMembershipDetailDtoStatus.fromJson(json['status'] as String),
  source: AdminMembershipDetailDtoSource.fromJson(json['source'] as String),
  entitled: json['entitled'] as bool,
  startsAt: DateTime.parse(json['startsAt'] as String),
  history: (json['history'] as List<dynamic>)
      .map((e) => MembershipHistoryItemDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  memberEmail: json['memberEmail'] as String?,
  currentPeriodEnd: json['currentPeriodEnd'] == null
      ? null
      : DateTime.parse(json['currentPeriodEnd'] as String),
  cancelledAt: json['cancelledAt'] == null
      ? null
      : DateTime.parse(json['cancelledAt'] as String),
);

Map<String, dynamic> _$AdminMembershipDetailDtoToJson(
  AdminMembershipDetailDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'userId': instance.userId,
  'memberName': instance.memberName,
  'memberEmail': instance.memberEmail,
  'status': instance.status,
  'source': instance.source,
  'entitled': instance.entitled,
  'startsAt': instance.startsAt.toIso8601String(),
  'currentPeriodEnd': instance.currentPeriodEnd?.toIso8601String(),
  'cancelledAt': instance.cancelledAt?.toIso8601String(),
  'history': instance.history,
};
