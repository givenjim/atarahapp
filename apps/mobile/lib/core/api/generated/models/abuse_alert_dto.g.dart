// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'abuse_alert_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AbuseAlertDto _$AbuseAlertDtoFromJson(Map<String, dynamic> json) =>
    AbuseAlertDto(
      id: json['id'] as String,
      action: json['action'] as String,
      entityType: json['entityType'] as String,
      createdAt: DateTime.parse(json['createdAt'] as String),
      entityId: json['entityId'] as String?,
      detail: json['detail'],
    );

Map<String, dynamic> _$AbuseAlertDtoToJson(AbuseAlertDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'action': instance.action,
      'entityType': instance.entityType,
      'entityId': instance.entityId,
      'detail': instance.detail,
      'createdAt': instance.createdAt.toIso8601String(),
    };
