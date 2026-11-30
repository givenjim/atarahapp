// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'booking_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BookingDto _$BookingDtoFromJson(Map<String, dynamic> json) => BookingDto(
  priceMinor: json['priceMinor'] as num,
  status: BookingStatus.fromJson(json['status'] as String),
  mentor: BookingMentorDto.fromJson(json['mentor'] as Map<String, dynamic>),
  sessionTypeId: json['sessionTypeId'] as String,
  sessionName: json['sessionName'] as String,
  durationMinutes: json['durationMinutes'] as num,
  format: json['format'] as String,
  startsAt: DateTime.parse(json['startsAt'] as String),
  endsAt: DateTime.parse(json['endsAt'] as String),
  rescheduleCount: json['rescheduleCount'] as num,
  canRate: json['canRate'] as bool,
  id: json['id'] as String,
  feeMinor: json['feeMinor'] as num,
  feeLabel: json['feeLabel'] as String,
  totalMinor: json['totalMinor'] as num,
  currency: json['currency'] as String,
  policy: CancellationPolicyDto.fromJson(
    json['policy'] as Map<String, dynamic>,
  ),
  menteeTimeZone: json['menteeTimeZone'] as String,
  feedback: json['feedback'] == null
      ? null
      : BookingFeedbackViewDto.fromJson(
          json['feedback'] as Map<String, dynamic>,
        ),
  hasMeetingLink: json['hasMeetingLink'] as bool,
  canJoin: json['canJoin'] as bool,
  createdAt: DateTime.parse(json['createdAt'] as String),
  canCancel: json['canCancel'] as bool,
  cancelPreview: CancelPreviewDto.fromJson(
    json['cancelPreview'] as Map<String, dynamic>,
  ),
  canReschedule: json['canReschedule'] as bool,
  accepted: json['accepted'] as bool,
  receiptNumber: json['receiptNumber'] as String?,
  refundPercent: json['refundPercent'] as num?,
  refundMinor: json['refundMinor'] as num?,
  cancelReason: json['cancelReason'] as String?,
  meetingLink: json['meetingLink'] as String?,
  holdExpiresAt: json['holdExpiresAt'] == null
      ? null
      : DateTime.parse(json['holdExpiresAt'] as String),
  objective: json['objective'] as String?,
  paymentId: json['paymentId'] as String?,
);

Map<String, dynamic> _$BookingDtoToJson(BookingDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'status': instance.status,
      'mentor': instance.mentor,
      'sessionTypeId': instance.sessionTypeId,
      'sessionName': instance.sessionName,
      'durationMinutes': instance.durationMinutes,
      'format': instance.format,
      'startsAt': instance.startsAt.toIso8601String(),
      'endsAt': instance.endsAt.toIso8601String(),
      'objective': instance.objective,
      'holdExpiresAt': instance.holdExpiresAt?.toIso8601String(),
      'priceMinor': instance.priceMinor,
      'feeMinor': instance.feeMinor,
      'feeLabel': instance.feeLabel,
      'totalMinor': instance.totalMinor,
      'currency': instance.currency,
      'policy': instance.policy,
      'menteeTimeZone': instance.menteeTimeZone,
      'meetingLink': instance.meetingLink,
      'hasMeetingLink': instance.hasMeetingLink,
      'canJoin': instance.canJoin,
      'canReschedule': instance.canReschedule,
      'canCancel': instance.canCancel,
      'cancelPreview': instance.cancelPreview,
      'accepted': instance.accepted,
      'paymentId': instance.paymentId,
      'receiptNumber': instance.receiptNumber,
      'refundPercent': instance.refundPercent,
      'refundMinor': instance.refundMinor,
      'cancelReason': instance.cancelReason,
      'feedback': instance.feedback,
      'canRate': instance.canRate,
      'rescheduleCount': instance.rescheduleCount,
      'createdAt': instance.createdAt.toIso8601String(),
    };
