// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'prepare_dto.g.dart';

@JsonSerializable()
class PrepareDto {
  const PrepareDto({
    this.prepare,
  });
  
  factory PrepareDto.fromJson(Map<String, Object?> json) => _$PrepareDtoFromJson(json);
  
  /// Preparation ideas shown in the summary that the member wants on the checklist.
  final List<String>? prepare;

  Map<String, Object?> toJson() => _$PrepareDtoToJson(this);
}
