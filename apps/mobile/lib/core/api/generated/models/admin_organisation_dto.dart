// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'county_ref_dto.dart';
import 'organisation_status.dart';
import 'organisation_type.dart';

part 'admin_organisation_dto.g.dart';

@JsonSerializable()
class AdminOrganisationDto {
  const AdminOrganisationDto({
    required this.id,
    required this.name,
    required this.type,
    required this.typeLabel,
    required this.verified,
    required this.status,
    required this.slug,
    required this.updatedAt,
    this.town,
    this.county,
    this.description,
    this.website,
    this.websiteDomain,
    this.publishedAt,
    this.importedAt,
  });
  
  factory AdminOrganisationDto.fromJson(Map<String, Object?> json) => _$AdminOrganisationDtoFromJson(json);
  
  final String id;
  final String name;
  final OrganisationType type;
  final String typeLabel;
  final String? town;
  final bool verified;
  final CountyRefDto? county;
  final String? description;

  /// https address. Open it only through the "Leaving Atarah" confirmation.
  final String? website;
  final String? websiteDomain;
  final OrganisationStatus status;
  final String slug;
  final DateTime? publishedAt;
  final DateTime? importedAt;
  final DateTime updatedAt;

  Map<String, Object?> toJson() => _$AdminOrganisationDtoToJson(this);
}
