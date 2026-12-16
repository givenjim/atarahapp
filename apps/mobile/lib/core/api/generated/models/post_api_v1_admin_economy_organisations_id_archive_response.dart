// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_organisation_dto.dart';

part 'post_api_v1_admin_economy_organisations_id_archive_response.g.dart';

@JsonSerializable()
class PostApiV1AdminEconomyOrganisationsIdArchiveResponse {
  const PostApiV1AdminEconomyOrganisationsIdArchiveResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1AdminEconomyOrganisationsIdArchiveResponse.fromJson(Map<String, Object?> json) => _$PostApiV1AdminEconomyOrganisationsIdArchiveResponseFromJson(json);
  
  final AdminOrganisationDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1AdminEconomyOrganisationsIdArchiveResponseToJson(this);
}
