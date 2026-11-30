// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'case_view_dto.dart';

part 'verification_overview_dto.g.dart';

@JsonSerializable()
class VerificationOverviewDto {
  const VerificationOverviewDto({
    required this.creative,
    required this.creativeEntitled,
    required this.skillEntitled,
    required this.slaWorkingDays,
  });

  factory VerificationOverviewDto.fromJson(Map<String, Object?> json) =>
      _$VerificationOverviewDtoFromJson(json);

  final CaseViewDto creative;

  /// The member holds the Pro entitlement for Verified Creative.
  final bool creativeEntitled;

  /// The member holds the Pro entitlement for skill verification.
  final bool skillEntitled;
  final num slaWorkingDays;

  Map<String, Object?> toJson() => _$VerificationOverviewDtoToJson(this);
}
