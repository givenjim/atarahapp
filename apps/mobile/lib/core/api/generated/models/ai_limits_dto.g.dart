// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'ai_limits_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AiLimitsDto _$AiLimitsDtoFromJson(Map<String, dynamic> json) => AiLimitsDto(
  userPerMinute: json['userPerMinute'] as num,
  globalPerMinute: json['globalPerMinute'] as num,
  monthlyCapFree: json['monthlyCapFree'] as num,
  monthlyCapPro: json['monthlyCapPro'] as num,
  debugRetention: json['debugRetention'] as bool,
  debugRetentionEffective: json['debugRetentionEffective'] as bool,
);

Map<String, dynamic> _$AiLimitsDtoToJson(AiLimitsDto instance) =>
    <String, dynamic>{
      'userPerMinute': instance.userPerMinute,
      'globalPerMinute': instance.globalPerMinute,
      'monthlyCapFree': instance.monthlyCapFree,
      'monthlyCapPro': instance.monthlyCapPro,
      'debugRetention': instance.debugRetention,
      'debugRetentionEffective': instance.debugRetentionEffective,
    };
