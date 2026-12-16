// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'access_review_role_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AccessReviewRoleDto _$AccessReviewRoleDtoFromJson(Map<String, dynamic> json) =>
    AccessReviewRoleDto(
      key: json['key'] as String,
      grantedAt: DateTime.parse(json['grantedAt'] as String),
      grantedBy: json['grantedBy'] as String?,
    );

Map<String, dynamic> _$AccessReviewRoleDtoToJson(
  AccessReviewRoleDto instance,
) => <String, dynamic>{
  'key': instance.key,
  'grantedAt': instance.grantedAt.toIso8601String(),
  'grantedBy': instance.grantedBy,
};
