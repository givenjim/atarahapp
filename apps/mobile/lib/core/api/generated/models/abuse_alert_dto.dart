// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'abuse_alert_dto.g.dart';

@JsonSerializable()
class AbuseAlertDto {
  const AbuseAlertDto({
    required this.id,
    required this.action,
    required this.entityType,
    required this.createdAt,
    this.entityId,
    this.detail,
  });
  
  factory AbuseAlertDto.fromJson(Map<String, Object?> json) => _$AbuseAlertDtoFromJson(json);
  
  final String id;
  final String action;
  final String entityType;
  final String? entityId;

  /// Counts and reasons only; never message text.
  final dynamic detail;
  final DateTime createdAt;

  Map<String, Object?> toJson() => _$AbuseAlertDtoToJson(this);
}
