// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'admin_person_dto.g.dart';

@JsonSerializable()
class AdminPersonDto {
  const AdminPersonDto({
    required this.userId,
    required this.name,
    this.email,
  });
  
  factory AdminPersonDto.fromJson(Map<String, Object?> json) => _$AdminPersonDtoFromJson(json);
  
  final String userId;
  final String name;
  final String? email;

  Map<String, Object?> toJson() => _$AdminPersonDtoToJson(this);
}
