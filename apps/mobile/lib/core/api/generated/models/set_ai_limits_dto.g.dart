// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'set_ai_limits_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SetAiLimitsDto _$SetAiLimitsDtoFromJson(Map<String, dynamic> json) =>
    SetAiLimitsDto(
      userPerMinute: json['userPerMinute'] as num?,
      globalPerMinute: json['globalPerMinute'] as num?,
      monthlyCapFree: json['monthlyCapFree'] as num?,
      monthlyCapPro: json['monthlyCapPro'] as num?,
      debugRetention: json['debugRetention'] as bool?,
    );

Map<String, dynamic> _$SetAiLimitsDtoToJson(SetAiLimitsDto instance) =>
    <String, dynamic>{
      'userPerMinute': instance.userPerMinute,
      'globalPerMinute': instance.globalPerMinute,
      'monthlyCapFree': instance.monthlyCapFree,
      'monthlyCapPro': instance.monthlyCapPro,
      'debugRetention': instance.debugRetention,
    };
