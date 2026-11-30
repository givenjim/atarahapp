// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_membership_detail_dto_source.dart';
import 'admin_membership_detail_dto_status.dart';
import 'membership_history_item_dto.dart';

part 'admin_membership_detail_dto.g.dart';

@JsonSerializable()
class AdminMembershipDetailDto {
  const AdminMembershipDetailDto({
    required this.id,
    required this.userId,
    required this.memberName,
    required this.status,
    required this.source,
    required this.entitled,
    required this.startsAt,
    required this.history,
    this.memberEmail,
    this.currentPeriodEnd,
    this.cancelledAt,
  });

  factory AdminMembershipDetailDto.fromJson(Map<String, Object?> json) =>
      _$AdminMembershipDetailDtoFromJson(json);

  final String id;
  final String userId;
  final String memberName;
  final String? memberEmail;
  final AdminMembershipDetailDtoStatus status;
  final AdminMembershipDetailDtoSource source;
  final bool entitled;
  final DateTime startsAt;
  final DateTime? currentPeriodEnd;
  final DateTime? cancelledAt;
  final List<MembershipHistoryItemDto> history;

  Map<String, Object?> toJson() => _$AdminMembershipDetailDtoToJson(this);
}
