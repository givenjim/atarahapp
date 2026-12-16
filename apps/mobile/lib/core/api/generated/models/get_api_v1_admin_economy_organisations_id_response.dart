// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_organisation_dto.dart';

part 'get_api_v1_admin_economy_organisations_id_response.g.dart';

@JsonSerializable()
class GetApiV1AdminEconomyOrganisationsIdResponse {
  const GetApiV1AdminEconomyOrganisationsIdResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminEconomyOrganisationsIdResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminEconomyOrganisationsIdResponseFromJson(json);
  
  final AdminOrganisationDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminEconomyOrganisationsIdResponseToJson(this);
}
