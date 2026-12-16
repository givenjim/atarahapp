// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'set_plan_price_dto.g.dart';

@JsonSerializable()
class SetPlanPriceDto {
  const SetPlanPriceDto({
    required this.priceMinor,
    required this.reason,
  });
  
  factory SetPlanPriceDto.fromJson(Map<String, Object?> json) => _$SetPlanPriceDtoFromJson(json);
  
  /// Minor units (cents). M-Pesa takes whole shillings, so a multiple of 100.
  final num priceMinor;
  final String reason;

  Map<String, Object?> toJson() => _$SetPlanPriceDtoToJson(this);
}
