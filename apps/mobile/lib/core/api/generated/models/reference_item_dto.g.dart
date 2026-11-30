// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reference_item_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReferenceItemDto _$ReferenceItemDtoFromJson(Map<String, dynamic> json) =>
    ReferenceItemDto(
      id: json['id'] as String,
      name: json['name'] as String,
      emailMasked: json['emailMasked'] as String,
      relationship: json['relationship'] as String,
      status: VerificationReferenceStatus.fromJson(json['status'] as String),
      sentAt: json['sentAt'] == null
          ? null
          : DateTime.parse(json['sentAt'] as String),
    );

Map<String, dynamic> _$ReferenceItemDtoToJson(ReferenceItemDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'emailMasked': instance.emailMasked,
      'relationship': instance.relationship,
      'status': instance.status,
      'sentAt': instance.sentAt?.toIso8601String(),
    };
