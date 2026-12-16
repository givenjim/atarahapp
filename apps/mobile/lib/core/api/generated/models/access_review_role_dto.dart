// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'access_review_role_dto.g.dart';

@JsonSerializable()
class AccessReviewRoleDto {
  const AccessReviewRoleDto({
    required this.key,
    required this.grantedAt,
    this.grantedBy,
  });
  
  factory AccessReviewRoleDto.fromJson(Map<String, Object?> json) => _$AccessReviewRoleDtoFromJson(json);
  
  final String key;
  final DateTime grantedAt;
  final String? grantedBy;

  Map<String, Object?> toJson() => _$AccessReviewRoleDtoToJson(this);
}
