// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'admin_event_dto.g.dart';

@JsonSerializable()
class AdminEventDto {
  const AdminEventDto({
    required this.action,
    required this.createdAt,
    this.actorName,
    this.note,
  });

  factory AdminEventDto.fromJson(Map<String, Object?> json) =>
      _$AdminEventDtoFromJson(json);

  final String action;
  final String? actorName;
  final String? note;
  final DateTime createdAt;

  Map<String, Object?> toJson() => _$AdminEventDtoToJson(this);
}
