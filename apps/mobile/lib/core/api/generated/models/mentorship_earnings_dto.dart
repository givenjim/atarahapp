// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'finance_day_dto.dart';

part 'mentorship_earnings_dto.g.dart';

@JsonSerializable()
class MentorshipEarningsDto {
  const MentorshipEarningsDto({
    required this.from,
    required this.to,
    required this.sessions,
    required this.grossMinor,
    required this.refundedMinor,
    required this.platformFeeMinor,
    required this.mentorNetMinor,
    required this.days,
  });

  factory MentorshipEarningsDto.fromJson(Map<String, Object?> json) =>
      _$MentorshipEarningsDtoFromJson(json);

  final String from;
  final String to;
  final num sessions;
  final num grossMinor;
  final num refundedMinor;
  final num platformFeeMinor;

  /// Owed to mentors after refunds, before pending manual refunds.
  final num mentorNetMinor;
  final List<FinanceDayDto> days;

  Map<String, Object?> toJson() => _$MentorshipEarningsDtoToJson(this);
}
