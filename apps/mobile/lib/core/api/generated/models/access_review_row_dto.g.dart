// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'access_review_row_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AccessReviewRowDto _$AccessReviewRowDtoFromJson(Map<String, dynamic> json) =>
    AccessReviewRowDto(
      userId: json['userId'] as String,
      fullName: json['fullName'] as String,
      status: json['status'] as String,
      roles: (json['roles'] as List<dynamic>)
          .map((e) => AccessReviewRoleDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      hasVerifiedTotp: json['hasVerifiedTotp'] as bool,
      flags: (json['flags'] as List<dynamic>)
          .map((e) => AccessReviewRowDtoFlags.fromJson(e as String))
          .toList(),
      email: json['email'] as String?,
      lastAdminActivityAt: json['lastAdminActivityAt'] == null
          ? null
          : DateTime.parse(json['lastAdminActivityAt'] as String),
      lastLoginAt: json['lastLoginAt'] == null
          ? null
          : DateTime.parse(json['lastLoginAt'] as String),
    );

Map<String, dynamic> _$AccessReviewRowDtoToJson(AccessReviewRowDto instance) =>
    <String, dynamic>{
      'userId': instance.userId,
      'fullName': instance.fullName,
      'email': instance.email,
      'status': instance.status,
      'roles': instance.roles,
      'hasVerifiedTotp': instance.hasVerifiedTotp,
      'lastAdminActivityAt': instance.lastAdminActivityAt?.toIso8601String(),
      'lastLoginAt': instance.lastLoginAt?.toIso8601String(),
      'flags': instance.flags,
    };
