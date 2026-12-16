// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'county_ref_dto.dart';
import 'organisation_type.dart';

part 'organisation_detail_dto.g.dart';

@JsonSerializable()
class OrganisationDetailDto {
  const OrganisationDetailDto({
    required this.id,
    required this.name,
    required this.type,
    required this.typeLabel,
    required this.verified,
    this.town,
    this.county,
    this.description,
    this.website,
    this.websiteDomain,
  });
  
  factory OrganisationDetailDto.fromJson(Map<String, Object?> json) => _$OrganisationDetailDtoFromJson(json);
  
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

  Map<String, Object?> toJson() => _$OrganisationDetailDtoToJson(this);
}
