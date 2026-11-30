// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'last_payment_dto.dart';
import 'membership_view_dto_plan.dart';
import 'membership_view_dto_source.dart';
import 'membership_view_dto_status.dart';
import 'next_payment_dto.dart';
import 'plan_row_dto.dart';
import 'scholarship_state_dto.dart';

part 'membership_view_dto.g.dart';

@JsonSerializable()
class MembershipViewDto {
  const MembershipViewDto({
    required this.plan,
    required this.proPriceLabel,
    required this.priceMinor,
    required this.currency,
    required this.comparison,
    required this.scholarshipNote,
    required this.canUpgrade,
    required this.canRenew,
    required this.canCancel,
    required this.canResume,
    required this.willRenew,
    required this.inGrace,
    required this.scholarship,
    this.status,
    this.source,
    this.currentPeriodEnd,
    this.graceEndsAt,
    this.nextPayment,
    this.lastPayment,
  });

  factory MembershipViewDto.fromJson(Map<String, Object?> json) =>
      _$MembershipViewDtoFromJson(json);

  final MembershipViewDtoPlan plan;
  final MembershipViewDtoStatus? status;
  final MembershipViewDtoSource? source;
  final DateTime? currentPeriodEnd;

  /// Pro monthly price from the platform setting, e.g. "KES 1,200/month".
  final String proPriceLabel;

  /// Pro monthly price in minor units (cents).
  final num priceMinor;
  final String currency;

  /// The Free versus Pro table.
  final List<PlanRowDto> comparison;

  /// The scholarship note shown under the table.
  final String scholarshipNote;
  final bool canUpgrade;

  /// Paid Pro that is due (inside the reminder window) or past due.
  final bool canRenew;
  final bool canCancel;

  /// A cancelled membership that is still inside its paid period.
  final bool canResume;

  /// Paid, active and not cancelled: it will need a renewal payment.
  final bool willRenew;

  /// Payment is late; Pro stays on until graceEndsAt.
  final bool inGrace;
  final DateTime? graceEndsAt;
  final NextPaymentDto? nextPayment;
  final LastPaymentDto? lastPayment;
  final ScholarshipStateDto scholarship;

  Map<String, Object?> toJson() => _$MembershipViewDtoToJson(this);
}
