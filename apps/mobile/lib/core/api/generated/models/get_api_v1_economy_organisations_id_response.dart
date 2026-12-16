// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'organisation_detail_dto.dart';

part 'get_api_v1_economy_organisations_id_response.g.dart';

@JsonSerializable()
class GetApiV1EconomyOrganisationsIdResponse {
  const GetApiV1EconomyOrganisationsIdResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1EconomyOrganisationsIdResponse.fromJson(Map<String, Object?> json) => _$GetApiV1EconomyOrganisationsIdResponseFromJson(json);
  
  final OrganisationDetailDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1EconomyOrganisationsIdResponseToJson(this);
}
