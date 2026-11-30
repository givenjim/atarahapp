// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'mentorship_earnings_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MentorshipEarningsDto _$MentorshipEarningsDtoFromJson(
  Map<String, dynamic> json,
) => MentorshipEarningsDto(
  from: json['from'] as String,
  to: json['to'] as String,
  sessions: json['sessions'] as num,
  grossMinor: json['grossMinor'] as num,
  refundedMinor: json['refundedMinor'] as num,
  platformFeeMinor: json['platformFeeMinor'] as num,
  mentorNetMinor: json['mentorNetMinor'] as num,
  days: (json['days'] as List<dynamic>)
      .map((e) => FinanceDayDto.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$MentorshipEarningsDtoToJson(
  MentorshipEarningsDto instance,
) => <String, dynamic>{
  'from': instance.from,
  'to': instance.to,
  'sessions': instance.sessions,
  'grossMinor': instance.grossMinor,
  'refundedMinor': instance.refundedMinor,
  'platformFeeMinor': instance.platformFeeMinor,
  'mentorNetMinor': instance.mentorNetMinor,
  'days': instance.days,
};
