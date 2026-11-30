// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'membership_report_dto.g.dart';

@JsonSerializable()
class MembershipReportDto {
  const MembershipReportDto({
    required this.activePro,
    required this.pastDue,
    required this.cancelledStillActive,
    required this.activeBySource,
    required this.startedLast30Days,
    required this.renewedLast30Days,
    required this.churnedLast30Days,
    required this.churnRate,
    required this.monthlyRecurringMinor,
    required this.currency,
    required this.scholarshipsSubmitted,
    required this.scholarshipsApproved,
    required this.scholarshipsRejected,
    required this.scholarshipMembersActive,
  });

  factory MembershipReportDto.fromJson(Map<String, Object?> json) =>
      _$MembershipReportDtoFromJson(json);

  final num activePro;
  final num pastDue;
  final num cancelledStillActive;
  final Map<String, int> activeBySource;

  /// Memberships started in the last 30 days.
  final num startedLast30Days;

  /// Paid renewals in the last 30 days.
  final num renewedLast30Days;

  /// Memberships that expired or were revoked in the last 30 days.
  final num churnedLast30Days;

  /// Churned in 30 days divided by (active now + churned), 0 to 1.
  final num churnRate;

  /// Paid memberships active now times the price, in minor units.
  final num monthlyRecurringMinor;
  final String currency;
  final num scholarshipsSubmitted;
  final num scholarshipsApproved;
  final num scholarshipsRejected;

  /// Pro memberships from a scholarship that are active now.
  final num scholarshipMembersActive;

  Map<String, Object?> toJson() => _$MembershipReportDtoToJson(this);
}
