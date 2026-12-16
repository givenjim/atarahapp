// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'opp_gap_item_dto.g.dart';

@JsonSerializable()
class OppGapItemDto {
  const OppGapItemDto({
    required this.ruleId,
    required this.label,
    this.detail,
    this.fixLabel,
    this.fixPath,
  });
  
  factory OppGapItemDto.fromJson(Map<String, Object?> json) => _$OppGapItemDtoFromJson(json);
  
  final String ruleId;
  final String label;

  /// Plain reason ("You have 1 of 3 projects").
  final String? detail;

  /// Label of the link that fixes it.
  final String? fixLabel;

  /// App route that fixes it.
  final String? fixPath;

  Map<String, Object?> toJson() => _$OppGapItemDtoToJson(this);
}
