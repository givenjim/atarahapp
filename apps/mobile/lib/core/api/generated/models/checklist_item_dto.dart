// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'checklist_item_dto.g.dart';

@JsonSerializable()
class ChecklistItemDto {
  const ChecklistItemDto({
    required this.id,
    required this.label,
    required this.done,
    required this.source,
    this.fixLabel,
    this.fixPath,
  });
  
  factory ChecklistItemDto.fromJson(Map<String, Object?> json) => _$ChecklistItemDtoFromJson(json);
  
  final String id;
  final String label;
  final bool done;

  /// missing | ai
  final String source;
  final String? fixLabel;
  final String? fixPath;

  Map<String, Object?> toJson() => _$ChecklistItemDtoToJson(this);
}
