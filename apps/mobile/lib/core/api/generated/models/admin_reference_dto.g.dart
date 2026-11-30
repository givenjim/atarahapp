// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_reference_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminReferenceDto _$AdminReferenceDtoFromJson(Map<String, dynamic> json) =>
    AdminReferenceDto(
      id: json['id'] as String,
      name: json['name'] as String,
      emailMasked: json['emailMasked'] as String,
      relationship: json['relationship'] as String,
      status: VerificationReferenceStatus.fromJson(json['status'] as String),
      comment: json['comment'] as String?,
      respondedAt: json['respondedAt'] == null
          ? null
          : DateTime.parse(json['respondedAt'] as String),
    );

Map<String, dynamic> _$AdminReferenceDtoToJson(AdminReferenceDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'emailMasked': instance.emailMasked,
      'relationship': instance.relationship,
      'status': instance.status,
      'comment': instance.comment,
      'respondedAt': instance.respondedAt?.toIso8601String(),
    };
