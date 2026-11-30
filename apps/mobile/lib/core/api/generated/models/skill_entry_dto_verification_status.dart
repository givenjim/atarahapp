// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

/// Skill verification (P2-M6). Public views show VERIFIED or NOT_SUBMITTED only.
@JsonEnum()
enum SkillEntryDtoVerificationStatus {
  @JsonValue('NOT_SUBMITTED')
  notSubmitted('NOT_SUBMITTED'),
  @JsonValue('SUBMITTED')
  submitted('SUBMITTED'),
  @JsonValue('UNDER_REVIEW')
  underReview('UNDER_REVIEW'),
  @JsonValue('VERIFIED')
  verified('VERIFIED'),
  @JsonValue('REJECTED')
  rejected('REJECTED'),
  @JsonValue('EXPIRED')
  expired('EXPIRED'),
  @JsonValue('REVOKED')
  revoked('REVOKED'),

  /// Default value for all unparsed values, allows backward compatibility when adding new values on the backend.
  $unknown(null);

  const SkillEntryDtoVerificationStatus(this.json);

  factory SkillEntryDtoVerificationStatus.fromJson(String json) =>
      values.firstWhere((e) => e.json == json, orElse: () => $unknown);

  final String? json;
  String toJson() {
    final value = json;
    if (value == null) {
      throw StateError(
        'Cannot convert enum value with null JSON representation to String. '
        'This usually happens for \$unknown or @JsonValue(null) entries.',
      );
    }
    return value as String;
  }

  @override
  String toString() => json?.toString() ?? super.toString();

  /// Returns all defined enum values excluding the $unknown value.
  static List<SkillEntryDtoVerificationStatus> get $valuesDefined =>
      values.where((value) => value != $unknown).toList();
}
