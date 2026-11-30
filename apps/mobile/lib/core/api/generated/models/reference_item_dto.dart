// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'verification_reference_status.dart';

part 'reference_item_dto.g.dart';

@JsonSerializable()
class ReferenceItemDto {
  const ReferenceItemDto({
    required this.id,
    required this.name,
    required this.emailMasked,
    required this.relationship,
    required this.status,
    this.sentAt,
  });

  factory ReferenceItemDto.fromJson(Map<String, Object?> json) =>
      _$ReferenceItemDtoFromJson(json);

  final String id;
  final String name;

  /// Masked, for example "ab***@gmail.com".
  final String emailMasked;
  final String relationship;
  final VerificationReferenceStatus status;
  final DateTime? sentAt;

  Map<String, Object?> toJson() => _$ReferenceItemDtoToJson(this);
}
