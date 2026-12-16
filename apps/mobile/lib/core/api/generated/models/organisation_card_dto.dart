// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'organisation_type.dart';

part 'organisation_card_dto.g.dart';

@JsonSerializable()
class OrganisationCardDto {
  const OrganisationCardDto({
    required this.id,
    required this.name,
    required this.type,
    required this.typeLabel,
    required this.verified,
    this.town,
  });
  
  factory OrganisationCardDto.fromJson(Map<String, Object?> json) => _$OrganisationCardDtoFromJson(json);
  
  final String id;
  final String name;
  final OrganisationType type;
  final String typeLabel;
  final String? town;
  final bool verified;

  Map<String, Object?> toJson() => _$OrganisationCardDtoToJson(this);
}
