// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'booking_feedback_view_dto.dart';
import 'booking_mentor_dto.dart';
import 'booking_status.dart';
import 'cancel_preview_dto.dart';
import 'cancellation_policy_dto.dart';

part 'booking_dto.g.dart';

@JsonSerializable()
class BookingDto {
  const BookingDto({
    required this.priceMinor,
    required this.status,
    required this.mentor,
    required this.sessionTypeId,
    required this.sessionName,
    required this.durationMinutes,
    required this.format,
    required this.startsAt,
    required this.endsAt,
    required this.rescheduleCount,
    required this.canRate,
    required this.id,
    required this.feeMinor,
    required this.feeLabel,
    required this.totalMinor,
    required this.currency,
    required this.policy,
    required this.menteeTimeZone,
    required this.feedback,
    required this.hasMeetingLink,
    required this.canJoin,
    required this.createdAt,
    required this.canCancel,
    required this.cancelPreview,
    required this.canReschedule,
    required this.accepted,
    this.receiptNumber,
    this.refundPercent,
    this.refundMinor,
    this.cancelReason,
    this.meetingLink,
    this.holdExpiresAt,
    this.objective,
    this.paymentId,
  });

  factory BookingDto.fromJson(Map<String, Object?> json) =>
      _$BookingDtoFromJson(json);

  final String id;
  final BookingStatus status;
  final BookingMentorDto mentor;
  final String sessionTypeId;
  final String sessionName;
  final num durationMinutes;
  final String format;
  final DateTime startsAt;
  final DateTime endsAt;
  final String? objective;

  /// While PENDING_PAYMENT: when the slot hold ends.
  final DateTime? holdExpiresAt;

  /// Minor units.
  final num priceMinor;

  /// Service fee, minor units.
  final num feeMinor;
  final String feeLabel;

  /// Minor units.
  final num totalMinor;
  final String currency;
  final CancellationPolicyDto policy;
  final String menteeTimeZone;

  /// Only while the session can be joined (15 minutes before the start until it ends).
  final String? meetingLink;

  /// The mentor has set a meeting link.
  final bool hasMeetingLink;
  final bool canJoin;
  final bool canReschedule;
  final bool canCancel;

  /// What cancelling right now would refund.
  final CancelPreviewDto cancelPreview;
  final bool accepted;
  final String? paymentId;
  final String? receiptNumber;
  final num? refundPercent;
  final num? refundMinor;
  final String? cancelReason;
  final BookingFeedbackViewDto? feedback;

  /// The session is over and the member has not rated it yet.
  final bool canRate;
  final num rescheduleCount;
  final DateTime createdAt;

  Map<String, Object?> toJson() => _$BookingDtoToJson(this);
}
