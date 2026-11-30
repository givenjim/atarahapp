// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_event_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminEventDto _$AdminEventDtoFromJson(Map<String, dynamic> json) =>
    AdminEventDto(
      action: json['action'] as String,
      createdAt: DateTime.parse(json['createdAt'] as String),
      actorName: json['actorName'] as String?,
      note: json['note'] as String?,
    );

Map<String, dynamic> _$AdminEventDtoToJson(AdminEventDto instance) =>
    <String, dynamic>{
      'action': instance.action,
      'actorName': instance.actorName,
      'note': instance.note,
      'createdAt': instance.createdAt.toIso8601String(),
    };
