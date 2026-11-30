// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_membership_dto_source.dart';
import 'admin_membership_dto_status.dart';

part 'admin_membership_dto.g.dart';

@JsonSerializable()
class AdminMembershipDto {
  const AdminMembershipDto({
    required this.id,
    required this.userId,
    required this.memberName,
    required this.status,
    required this.source,
    required this.entitled,
    required this.startsAt,
    this.memberEmail,
    this.currentPeriodEnd,
    this.cancelledAt,
  });

  factory AdminMembershipDto.fromJson(Map<String, Object?> json) =>
      _$AdminMembershipDtoFromJson(json);

  final String id;
  final String userId;
  final String memberName;
  final String? memberEmail;
  final AdminMembershipDtoStatus status;
  final AdminMembershipDtoSource source;
  final bool entitled;
  final DateTime startsAt;
  final DateTime? currentPeriodEnd;
  final DateTime? cancelledAt;

  Map<String, Object?> toJson() => _$AdminMembershipDtoToJson(this);
}
