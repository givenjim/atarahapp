// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'opp_point_dto.g.dart';

@JsonSerializable()
class OppPointDto {
  const OppPointDto({
    required this.kind,
    required this.tone,
    required this.title,
    required this.text,
  });
  
  factory OppPointDto.fromJson(Map<String, Object?> json) => _$OppPointDtoFromJson(json);
  
  /// qualify | prepare | timing
  final String kind;

  /// good | warn | info
  final String tone;
  final String title;
  final String text;

  Map<String, Object?> toJson() => _$OppPointDtoToJson(this);
}
