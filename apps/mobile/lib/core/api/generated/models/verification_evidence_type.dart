// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

@JsonEnum()
enum VerificationEvidenceType {
  @JsonValue('GOVERNMENT_ID')
  governmentId('GOVERNMENT_ID'),
  @JsonValue('PORTFOLIO_PROJECT')
  portfolioProject('PORTFOLIO_PROJECT'),
  @JsonValue('REFERENCE')
  reference('REFERENCE'),
  @JsonValue('DOCUMENT')
  document('DOCUMENT'),
  @JsonValue('LINK')
  link('LINK'),

  /// Default value for all unparsed values, allows backward compatibility when adding new values on the backend.
  $unknown(null);

  const VerificationEvidenceType(this.json);

  factory VerificationEvidenceType.fromJson(String json) =>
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
  static List<VerificationEvidenceType> get $valuesDefined =>
      values.where((value) => value != $unknown).toList();
}
