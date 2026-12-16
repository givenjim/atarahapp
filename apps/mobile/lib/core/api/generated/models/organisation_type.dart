// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

@JsonEnum()
enum OrganisationType {
  @JsonValue('GOVERNMENT_AGENCY')
  governmentAgency('GOVERNMENT_AGENCY'),
  @JsonValue('CREATIVE_SPACE')
  creativeSpace('CREATIVE_SPACE'),
  @JsonValue('FESTIVAL')
  festival('FESTIVAL'),
  @JsonValue('STUDIO')
  studio('STUDIO'),
  @JsonValue('GALLERY')
  gallery('GALLERY'),
  @JsonValue('VENUE')
  venue('VENUE'),
  @JsonValue('TRAINING_ORGANISATION')
  trainingOrganisation('TRAINING_ORGANISATION'),
  @JsonValue('LABEL')
  label('LABEL'),
  @JsonValue('NGO')
  ngo('NGO'),
  @JsonValue('OTHER')
  other('OTHER'),
  /// Default value for all unparsed values, allows backward compatibility when adding new values on the backend.
  $unknown(null);

  const OrganisationType(this.json);

  factory OrganisationType.fromJson(String json) => values.firstWhere(
        (e) => e.json == json,
        orElse: () => $unknown,
      );

  final String? json;
  String toJson() {
    final value = json;
    if (value == null) {
      throw StateError('Cannot convert enum value with null JSON representation to String. '
          'This usually happens for \$unknown or @JsonValue(null) entries.');
    }
    return value as String;
  }

  @override
  String toString() => json?.toString() ?? super.toString();
  /// Returns all defined enum values excluding the $unknown value.
  static List<OrganisationType> get $valuesDefined => values.where((value) => value != $unknown).toList();
}
