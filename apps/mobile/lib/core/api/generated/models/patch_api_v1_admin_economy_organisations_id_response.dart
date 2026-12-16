// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_organisation_dto.dart';

part 'patch_api_v1_admin_economy_organisations_id_response.g.dart';

@JsonSerializable()
class PatchApiV1AdminEconomyOrganisationsIdResponse {
  const PatchApiV1AdminEconomyOrganisationsIdResponse({
    required this.data,
    this.meta,
  });
  
  factory PatchApiV1AdminEconomyOrganisationsIdResponse.fromJson(Map<String, Object?> json) => _$PatchApiV1AdminEconomyOrganisationsIdResponseFromJson(json);
  
  final AdminOrganisationDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PatchApiV1AdminEconomyOrganisationsIdResponseToJson(this);
}
