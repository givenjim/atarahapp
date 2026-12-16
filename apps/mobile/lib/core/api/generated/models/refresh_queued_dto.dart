// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'refresh_queued_dto.g.dart';

@JsonSerializable()
class RefreshQueuedDto {
  const RefreshQueuedDto({
    required this.queued,
  });
  
  factory RefreshQueuedDto.fromJson(Map<String, Object?> json) => _$RefreshQueuedDtoFromJson(json);
  
  final bool queued;

  Map<String, Object?> toJson() => _$RefreshQueuedDtoToJson(this);
}
