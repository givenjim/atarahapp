// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_rising_talent_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminRisingTalentDto _$AdminRisingTalentDtoFromJson(
  Map<String, dynamic> json,
) => AdminRisingTalentDto(
  id: json['id'] as String,
  handle: json['handle'] as String,
  displayName: json['displayName'] as String,
  locationHidden: json['locationHidden'] as bool,
  reason: json['reason'] as String,
  active: json['active'] as bool,
  eligible: json['eligible'] as bool,
  createdAt: DateTime.parse(json['createdAt'] as String),
  county: json['county'] as String?,
  endedAt: json['endedAt'] == null
      ? null
      : DateTime.parse(json['endedAt'] as String),
  endedReason: json['endedReason'] as String?,
);

Map<String, dynamic> _$AdminRisingTalentDtoToJson(
  AdminRisingTalentDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'handle': instance.handle,
  'displayName': instance.displayName,
  'county': instance.county,
  'locationHidden': instance.locationHidden,
  'reason': instance.reason,
  'active': instance.active,
  'eligible': instance.eligible,
  'createdAt': instance.createdAt.toIso8601String(),
  'endedAt': instance.endedAt?.toIso8601String(),
  'endedReason': instance.endedReason,
};
