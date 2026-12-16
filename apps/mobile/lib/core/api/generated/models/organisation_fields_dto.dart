// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'organisation_type.dart';

part 'organisation_fields_dto.g.dart';

@JsonSerializable()
class OrganisationFieldsDto {
  const OrganisationFieldsDto({
    required this.name,
    required this.type,
    this.countyId,
    this.town,
    this.description,
    this.website,
    this.verified,
  });
  
  factory OrganisationFieldsDto.fromJson(Map<String, Object?> json) => _$OrganisationFieldsDtoFromJson(json);
  
  final String name;
  final OrganisationType type;
  final dynamic countyId;
  final dynamic town;
  final dynamic description;

  /// https address.
  final dynamic website;
  final bool? verified;

  Map<String, Object?> toJson() => _$OrganisationFieldsDtoToJson(this);
}
