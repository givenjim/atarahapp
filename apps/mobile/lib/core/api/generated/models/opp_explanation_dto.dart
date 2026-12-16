// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'opp_gap_item_dto.dart';
import 'opp_point_dto.dart';

part 'opp_explanation_dto.g.dart';

@JsonSerializable()
class OppExplanationDto {
  const OppExplanationDto({
    required this.aiAssisted,
    required this.applied,
    required this.testMode,
    required this.interactionId,
    required this.templateVersion,
    required this.opportunityId,
    required this.summary,
    required this.keyPoints,
    required this.prepare,
    required this.timing,
    required this.points,
    required this.verdict,
    required this.met,
    required this.missing,
  });
  
  factory OppExplanationDto.fromJson(Map<String, Object?> json) => _$OppExplanationDtoFromJson(json);
  
  /// Always true: label the text "AI-assisted".
  final bool aiAssisted;

  /// Always false: nothing is written until the member applies it.
  final bool applied;

  /// True when the fake provider answered: label "AI preview (test mode)".
  final bool testMode;
  final String interactionId;
  final String templateVersion;
  final String opportunityId;

  /// AI summary in plain words.
  final String summary;
  final List<String> keyPoints;

  /// Preparation ideas from the AI (not eligibility).
  final List<String> prepare;
  final String timing;

  /// "You likely qualify / Prepare / Timing", computed from the real profile-gap result.
  final List<OppPointDto> points;

  /// READY | MISSING | UNCHECKED | NO_RULES
  final String verdict;

  /// Requirements the member meets (from the real check).
  final List<String> met;

  /// Requirements not met (from the real check).
  final List<OppGapItemDto> missing;

  Map<String, Object?> toJson() => _$OppExplanationDtoToJson(this);
}
