// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'membership_view_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MembershipViewDto _$MembershipViewDtoFromJson(
  Map<String, dynamic> json,
) => MembershipViewDto(
  plan: MembershipViewDtoPlan.fromJson(json['plan'] as String),
  proPriceLabel: json['proPriceLabel'] as String,
  priceMinor: json['priceMinor'] as num,
  currency: json['currency'] as String,
  comparison: (json['comparison'] as List<dynamic>)
      .map((e) => PlanRowDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  scholarshipNote: json['scholarshipNote'] as String,
  canUpgrade: json['canUpgrade'] as bool,
  canRenew: json['canRenew'] as bool,
  canCancel: json['canCancel'] as bool,
  canResume: json['canResume'] as bool,
  willRenew: json['willRenew'] as bool,
  inGrace: json['inGrace'] as bool,
  scholarship: ScholarshipStateDto.fromJson(
    json['scholarship'] as Map<String, dynamic>,
  ),
  status: json['status'] == null
      ? null
      : MembershipViewDtoStatus.fromJson(json['status'] as String),
  source: json['source'] == null
      ? null
      : MembershipViewDtoSource.fromJson(json['source'] as String),
  currentPeriodEnd: json['currentPeriodEnd'] == null
      ? null
      : DateTime.parse(json['currentPeriodEnd'] as String),
  graceEndsAt: json['graceEndsAt'] == null
      ? null
      : DateTime.parse(json['graceEndsAt'] as String),
  nextPayment: json['nextPayment'] == null
      ? null
      : NextPaymentDto.fromJson(json['nextPayment'] as Map<String, dynamic>),
  lastPayment: json['lastPayment'] == null
      ? null
      : LastPaymentDto.fromJson(json['lastPayment'] as Map<String, dynamic>),
);

Map<String, dynamic> _$MembershipViewDtoToJson(MembershipViewDto instance) =>
    <String, dynamic>{
      'plan': instance.plan,
      'status': instance.status,
      'source': instance.source,
      'currentPeriodEnd': instance.currentPeriodEnd?.toIso8601String(),
      'proPriceLabel': instance.proPriceLabel,
      'priceMinor': instance.priceMinor,
      'currency': instance.currency,
      'comparison': instance.comparison,
      'scholarshipNote': instance.scholarshipNote,
      'canUpgrade': instance.canUpgrade,
      'canRenew': instance.canRenew,
      'canCancel': instance.canCancel,
      'canResume': instance.canResume,
      'willRenew': instance.willRenew,
      'inGrace': instance.inGrace,
      'graceEndsAt': instance.graceEndsAt?.toIso8601String(),
      'nextPayment': instance.nextPayment,
      'lastPayment': instance.lastPayment,
      'scholarship': instance.scholarship,
    };
