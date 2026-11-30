// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_booking_ledger_dto.dart';
import 'admin_booking_payment_dto.dart';
import 'admin_booking_refund_dto.dart';
import 'admin_feedback_dto.dart';
import 'admin_person_dto.dart';
import 'booking_status.dart';
import 'no_show_party.dart';

part 'admin_booking_detail_dto.g.dart';

@JsonSerializable()
class AdminBookingDetailDto {
  const AdminBookingDetailDto({
    required this.id,
    required this.status,
    required this.mentee,
    required this.mentor,
    required this.sessionName,
    required this.startsAt,
    required this.endsAt,
    required this.totalMinor,
    required this.currency,
    required this.createdAt,
    required this.accepted,
    required this.rescheduleCount,
    required this.refunds,
    required this.ledger,
    this.refundMinor,
    this.objective,
    this.meetingLink,
    this.cancelReason,
    this.noShowParty,
    this.payment,
    this.feedback,
  });

  factory AdminBookingDetailDto.fromJson(Map<String, Object?> json) =>
      _$AdminBookingDetailDtoFromJson(json);

  final String id;
  final BookingStatus status;
  final AdminPersonDto mentee;
  final AdminPersonDto mentor;
  final String sessionName;
  final DateTime startsAt;
  final DateTime endsAt;
  final num totalMinor;
  final String currency;
  final num? refundMinor;
  final DateTime createdAt;
  final String? objective;
  final String? meetingLink;
  final String? cancelReason;
  final NoShowParty? noShowParty;
  final bool accepted;
  final num rescheduleCount;
  final AdminBookingPaymentDto? payment;
  final List<AdminBookingRefundDto> refunds;
  final List<AdminBookingLedgerDto> ledger;
  final AdminFeedbackDto? feedback;

  Map<String, Object?> toJson() => _$AdminBookingDetailDtoToJson(this);
}
