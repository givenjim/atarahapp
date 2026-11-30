// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'set_plan_price_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SetPlanPriceDto _$SetPlanPriceDtoFromJson(Map<String, dynamic> json) =>
    SetPlanPriceDto(
      priceMinor: json['priceMinor'] as num,
      reason: json['reason'] as String,
    );

Map<String, dynamic> _$SetPlanPriceDtoToJson(SetPlanPriceDto instance) =>
    <String, dynamic>{
      'priceMinor': instance.priceMinor,
      'reason': instance.reason,
    };
