// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_organisation_dto.dart';

part 'post_api_v1_admin_economy_organisations_response.g.dart';

@JsonSerializable()
class PostApiV1AdminEconomyOrganisationsResponse {
  const PostApiV1AdminEconomyOrganisationsResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AdminEconomyOrganisationsResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AdminEconomyOrganisationsResponseFromJson(json);
  
  final AdminOrganisationDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AdminEconomyOrganisationsResponseToJson(this);
}
