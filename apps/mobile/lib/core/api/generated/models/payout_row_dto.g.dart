// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'payout_row_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PayoutRowDto _$PayoutRowDtoFromJson(Map<String, dynamic> json) => PayoutRowDto(
  mentorUserId: json['mentorUserId'] as String,
  mentorName: json['mentorName'] as String,
  currency: json['currency'] as String,
  sessions: json['sessions'] as num,
  grossMinor: json['grossMinor'] as num,
  refundedMinor: json['refundedMinor'] as num,
  platformFeeMinor: json['platformFeeMinor'] as num,
  pendingRefundMinor: json['pendingRefundMinor'] as num,
  netMinor: json['netMinor'] as num,
  mentorEmail: json['mentorEmail'] as String?,
);

Map<String, dynamic> _$PayoutRowDtoToJson(PayoutRowDto instance) =>
    <String, dynamic>{
      'mentorUserId': instance.mentorUserId,
      'mentorName': instance.mentorName,
      'mentorEmail': instance.mentorEmail,
      'currency': instance.currency,
      'sessions': instance.sessions,
      'grossMinor': instance.grossMinor,
      'refundedMinor': instance.refundedMinor,
      'platformFeeMinor': instance.platformFeeMinor,
      'pendingRefundMinor': instance.pendingRefundMinor,
      'netMinor': instance.netMinor,
    };
