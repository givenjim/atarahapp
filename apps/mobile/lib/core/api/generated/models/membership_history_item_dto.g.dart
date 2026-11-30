// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'membership_history_item_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MembershipHistoryItemDto _$MembershipHistoryItemDtoFromJson(
  Map<String, dynamic> json,
) => MembershipHistoryItemDto(
  id: json['id'] as String,
  type: json['type'] as String,
  createdAt: DateTime.parse(json['createdAt'] as String),
  fromStatus: json['fromStatus'] as String?,
  toStatus: json['toStatus'] as String?,
  periodEnd: json['periodEnd'] == null
      ? null
      : DateTime.parse(json['periodEnd'] as String),
  actorId: json['actorId'] as String?,
  paymentId: json['paymentId'] as String?,
  reason: json['reason'] as String?,
);

Map<String, dynamic> _$MembershipHistoryItemDtoToJson(
  MembershipHistoryItemDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': instance.type,
  'fromStatus': instance.fromStatus,
  'toStatus': instance.toStatus,
  'periodEnd': instance.periodEnd?.toIso8601String(),
  'actorId': instance.actorId,
  'paymentId': instance.paymentId,
  'reason': instance.reason,
  'createdAt': instance.createdAt.toIso8601String(),
};
