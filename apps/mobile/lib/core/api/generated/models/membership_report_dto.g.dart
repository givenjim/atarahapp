// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'membership_report_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MembershipReportDto _$MembershipReportDtoFromJson(Map<String, dynamic> json) =>
    MembershipReportDto(
      activePro: json['activePro'] as num,
      pastDue: json['pastDue'] as num,
      cancelledStillActive: json['cancelledStillActive'] as num,
      activeBySource: Map<String, int>.from(json['activeBySource'] as Map),
      startedLast30Days: json['startedLast30Days'] as num,
      renewedLast30Days: json['renewedLast30Days'] as num,
      churnedLast30Days: json['churnedLast30Days'] as num,
      churnRate: json['churnRate'] as num,
      monthlyRecurringMinor: json['monthlyRecurringMinor'] as num,
      currency: json['currency'] as String,
      scholarshipsSubmitted: json['scholarshipsSubmitted'] as num,
      scholarshipsApproved: json['scholarshipsApproved'] as num,
      scholarshipsRejected: json['scholarshipsRejected'] as num,
      scholarshipMembersActive: json['scholarshipMembersActive'] as num,
    );

Map<String, dynamic> _$MembershipReportDtoToJson(
  MembershipReportDto instance,
) => <String, dynamic>{
  'activePro': instance.activePro,
  'pastDue': instance.pastDue,
  'cancelledStillActive': instance.cancelledStillActive,
  'activeBySource': instance.activeBySource,
  'startedLast30Days': instance.startedLast30Days,
  'renewedLast30Days': instance.renewedLast30Days,
  'churnedLast30Days': instance.churnedLast30Days,
  'churnRate': instance.churnRate,
  'monthlyRecurringMinor': instance.monthlyRecurringMinor,
  'currency': instance.currency,
  'scholarshipsSubmitted': instance.scholarshipsSubmitted,
  'scholarshipsApproved': instance.scholarshipsApproved,
  'scholarshipsRejected': instance.scholarshipsRejected,
  'scholarshipMembersActive': instance.scholarshipMembersActive,
};
