// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'checklist_item_dto.dart';

part 'prepare_result_dto.g.dart';

@JsonSerializable()
class PrepareResultDto {
  const PrepareResultDto({
    required this.opportunityId,
    required this.checklist,
  });
  
  factory PrepareResultDto.fromJson(Map<String, Object?> json) => _$PrepareResultDtoFromJson(json);
  
  final String opportunityId;
  final List<ChecklistItemDto> checklist;

  Map<String, Object?> toJson() => _$PrepareResultDtoToJson(this);
}
