// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'membership_history_item_dto.g.dart';

@JsonSerializable()
class MembershipHistoryItemDto {
  const MembershipHistoryItemDto({
    required this.id,
    required this.type,
    required this.createdAt,
    this.fromStatus,
    this.toStatus,
    this.periodEnd,
    this.actorId,
    this.paymentId,
    this.reason,
  });

  factory MembershipHistoryItemDto.fromJson(Map<String, Object?> json) =>
      _$MembershipHistoryItemDtoFromJson(json);

  final String id;
  final String type;
  final String? fromStatus;
  final String? toStatus;
  final DateTime? periodEnd;
  final String? actorId;
  final String? paymentId;
  final String? reason;
  final DateTime createdAt;

  Map<String, Object?> toJson() => _$MembershipHistoryItemDtoToJson(this);
}
