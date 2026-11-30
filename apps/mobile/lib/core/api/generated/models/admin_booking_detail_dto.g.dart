// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_booking_detail_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminBookingDetailDto _$AdminBookingDetailDtoFromJson(
  Map<String, dynamic> json,
) => AdminBookingDetailDto(
  id: json['id'] as String,
  status: BookingStatus.fromJson(json['status'] as String),
  mentee: AdminPersonDto.fromJson(json['mentee'] as Map<String, dynamic>),
  mentor: AdminPersonDto.fromJson(json['mentor'] as Map<String, dynamic>),
  sessionName: json['sessionName'] as String,
  startsAt: DateTime.parse(json['startsAt'] as String),
  endsAt: DateTime.parse(json['endsAt'] as String),
  totalMinor: json['totalMinor'] as num,
  currency: json['currency'] as String,
  createdAt: DateTime.parse(json['createdAt'] as String),
  accepted: json['accepted'] as bool,
  rescheduleCount: json['rescheduleCount'] as num,
  refunds: (json['refunds'] as List<dynamic>)
      .map((e) => AdminBookingRefundDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  ledger: (json['ledger'] as List<dynamic>)
      .map((e) => AdminBookingLedgerDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  refundMinor: json['refundMinor'] as num?,
  objective: json['objective'] as String?,
  meetingLink: json['meetingLink'] as String?,
  cancelReason: json['cancelReason'] as String?,
  noShowParty: json['noShowParty'] == null
      ? null
      : NoShowParty.fromJson(json['noShowParty'] as String),
  payment: json['payment'] == null
      ? null
      : AdminBookingPaymentDto.fromJson(
          json['payment'] as Map<String, dynamic>,
        ),
  feedback: json['feedback'] == null
      ? null
      : AdminFeedbackDto.fromJson(json['feedback'] as Map<String, dynamic>),
);

Map<String, dynamic> _$AdminBookingDetailDtoToJson(
  AdminBookingDetailDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'status': instance.status,
  'mentee': instance.mentee,
  'mentor': instance.mentor,
  'sessionName': instance.sessionName,
  'startsAt': instance.startsAt.toIso8601String(),
  'endsAt': instance.endsAt.toIso8601String(),
  'totalMinor': instance.totalMinor,
  'currency': instance.currency,
  'refundMinor': instance.refundMinor,
  'createdAt': instance.createdAt.toIso8601String(),
  'objective': instance.objective,
  'meetingLink': instance.meetingLink,
  'cancelReason': instance.cancelReason,
  'noShowParty': instance.noShowParty,
  'accepted': instance.accepted,
  'rescheduleCount': instance.rescheduleCount,
  'payment': instance.payment,
  'refunds': instance.refunds,
  'ledger': instance.ledger,
  'feedback': instance.feedback,
};
