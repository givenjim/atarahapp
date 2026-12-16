// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'admin_rising_talent_dto.g.dart';

@JsonSerializable()
class AdminRisingTalentDto {
  const AdminRisingTalentDto({
    required this.id,
    required this.handle,
    required this.displayName,
    required this.locationHidden,
    required this.reason,
    required this.active,
    required this.eligible,
    required this.createdAt,
    this.county,
    this.endedAt,
    this.endedReason,
  });
  
  factory AdminRisingTalentDto.fromJson(Map<String, Object?> json) => _$AdminRisingTalentDtoFromJson(json);
  
  final String id;
  final String handle;
  final String displayName;

  /// County as staff see it, whatever its visibility.
  final String? county;
  final bool locationHidden;
  final String reason;
  final bool active;

  /// False when the member can no longer be shown (account inactive, onboarding undone).
  final bool eligible;
  final DateTime createdAt;
  final DateTime? endedAt;
  final String? endedReason;

  Map<String, Object?> toJson() => _$AdminRisingTalentDtoToJson(this);
}
