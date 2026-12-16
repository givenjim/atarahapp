// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'set_ai_limits_dto.g.dart';

@JsonSerializable()
class SetAiLimitsDto {
  const SetAiLimitsDto({
    this.userPerMinute,
    this.globalPerMinute,
    this.monthlyCapFree,
    this.monthlyCapPro,
    this.debugRetention,
  });
  
  factory SetAiLimitsDto.fromJson(Map<String, Object?> json) => _$SetAiLimitsDtoFromJson(json);
  
  final num? userPerMinute;
  final num? globalPerMinute;
  final num? monthlyCapFree;
  final num? monthlyCapPro;
  final bool? debugRetention;

  Map<String, Object?> toJson() => _$SetAiLimitsDtoToJson(this);
}
