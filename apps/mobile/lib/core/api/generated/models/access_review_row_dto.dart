// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'access_review_role_dto.dart';
import 'access_review_row_dto_flags.dart';

part 'access_review_row_dto.g.dart';

@JsonSerializable()
class AccessReviewRowDto {
  const AccessReviewRowDto({
    required this.userId,
    required this.fullName,
    required this.status,
    required this.roles,
    required this.hasVerifiedTotp,
    required this.flags,
    this.email,
    this.lastAdminActivityAt,
    this.lastLoginAt,
  });
  
  factory AccessReviewRowDto.fromJson(Map<String, Object?> json) => _$AccessReviewRowDtoFromJson(json);
  
  final String userId;
  final String fullName;
  final String? email;
  final String status;
  final List<AccessReviewRoleDto> roles;
  final bool hasVerifiedTotp;
  final DateTime? lastAdminActivityAt;
  final DateTime? lastLoginAt;
  final List<AccessReviewRowDtoFlags> flags;

  Map<String, Object?> toJson() => _$AccessReviewRowDtoToJson(this);
}
