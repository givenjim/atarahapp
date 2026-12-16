// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'organisation_type.dart';

part 'update_organisation_dto.g.dart';

@JsonSerializable()
class UpdateOrganisationDto {
  const UpdateOrganisationDto({
    required this.name,
    required this.type,
    required this.countyId,
    required this.town,
    required this.description,
    required this.website,
    required this.verified,
  });
  
  factory UpdateOrganisationDto.fromJson(Map<String, Object?> json) => _$UpdateOrganisationDtoFromJson(json);
  
  final String name;
  final OrganisationType type;
  final dynamic countyId;
  final dynamic town;
  final dynamic description;
  final dynamic website;
  final bool verified;

  Map<String, Object?> toJson() => _$UpdateOrganisationDtoToJson(this);
}
