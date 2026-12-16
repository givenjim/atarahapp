// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'marketing_consent_dto.g.dart';

@JsonSerializable()
class MarketingConsentDto {
  const MarketingConsentDto({
    required this.granted,
    this.since,
  });
  
  factory MarketingConsentDto.fromJson(Map<String, Object?> json) => _$MarketingConsentDtoFromJson(json);
  
  final bool granted;
  final DateTime? since;

  Map<String, Object?> toJson() => _$MarketingConsentDtoToJson(this);
}
