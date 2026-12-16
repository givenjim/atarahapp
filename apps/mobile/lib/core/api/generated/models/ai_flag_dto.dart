// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'ai_flag_dto.g.dart';

@JsonSerializable()
class AiFlagDto {
  const AiFlagDto({
    required this.key,
    required this.description,
    required this.enabled,
    required this.capabilities,
  });
  
  factory AiFlagDto.fromJson(Map<String, Object?> json) => _$AiFlagDtoFromJson(json);
  
  final String key;
  final String description;
  final bool enabled;

  /// Capability ids switched by this flag.
  final List<String> capabilities;

  Map<String, Object?> toJson() => _$AiFlagDtoToJson(this);
}
