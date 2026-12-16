// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'extend_membership_dto.g.dart';

@JsonSerializable()
class ExtendMembershipDto {
  const ExtendMembershipDto({
    required this.reason,
    required this.days,
  });
  
  factory ExtendMembershipDto.fromJson(Map<String, Object?> json) => _$ExtendMembershipDtoFromJson(json);
  
  final String reason;

  /// Days to add to the paid period.
  final num days;

  Map<String, Object?> toJson() => _$ExtendMembershipDtoToJson(this);
}
