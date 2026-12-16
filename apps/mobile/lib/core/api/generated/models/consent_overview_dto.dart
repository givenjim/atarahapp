// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'consent_item_dto.dart';
import 'marketing_consent_dto.dart';

part 'consent_overview_dto.g.dart';

@JsonSerializable()
class ConsentOverviewDto {
  const ConsentOverviewDto({
    required this.documents,
    required this.marketing,
  });
  
  factory ConsentOverviewDto.fromJson(Map<String, Object?> json) => _$ConsentOverviewDtoFromJson(json);
  
  final List<ConsentItemDto> documents;
  final MarketingConsentDto marketing;

  Map<String, Object?> toJson() => _$ConsentOverviewDtoToJson(this);
}
