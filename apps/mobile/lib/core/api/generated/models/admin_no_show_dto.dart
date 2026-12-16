// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'no_show_party.dart';

part 'admin_no_show_dto.g.dart';

@JsonSerializable()
class AdminNoShowDto {
  const AdminNoShowDto({
    required this.party,
    required this.reason,
  });
  
  factory AdminNoShowDto.fromJson(Map<String, Object?> json) => _$AdminNoShowDtoFromJson(json);
  
  final NoShowParty party;
  final String reason;

  Map<String, Object?> toJson() => _$AdminNoShowDtoToJson(this);
}
