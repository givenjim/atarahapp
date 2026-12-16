// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_organisation_dto.dart';

part 'get_api_v1_admin_economy_organisations_response.g.dart';

@JsonSerializable()
class GetApiV1AdminEconomyOrganisationsResponse {
  const GetApiV1AdminEconomyOrganisationsResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminEconomyOrganisationsResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminEconomyOrganisationsResponseFromJson(json);
  
  final List<AdminOrganisationDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminEconomyOrganisationsResponseToJson(this);
}
