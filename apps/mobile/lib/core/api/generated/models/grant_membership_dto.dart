// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'grant_membership_dto_source.dart';

part 'grant_membership_dto.g.dart';

@JsonSerializable()
class GrantMembershipDto {
  const GrantMembershipDto({
    required this.userId,
    required this.months,
    required this.reason,
    this.source = GrantMembershipDtoSource.adminGrant,
  });

  factory GrantMembershipDto.fromJson(Map<String, Object?> json) =>
      _$GrantMembershipDtoFromJson(json);

  final String userId;
  final num months;
  final GrantMembershipDtoSource source;
  final String reason;

  Map<String, Object?> toJson() => _$GrantMembershipDtoToJson(this);
}
