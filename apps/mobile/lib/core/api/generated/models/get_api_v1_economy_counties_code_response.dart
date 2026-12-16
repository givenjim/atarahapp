// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'county_ecosystem_dto.dart';

part 'get_api_v1_economy_counties_code_response.g.dart';

@JsonSerializable()
class GetApiV1EconomyCountiesCodeResponse {
  const GetApiV1EconomyCountiesCodeResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1EconomyCountiesCodeResponse.fromJson(Map<String, Object?> json) => _$GetApiV1EconomyCountiesCodeResponseFromJson(json);
  
  final CountyEcosystemDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1EconomyCountiesCodeResponseToJson(this);
}
