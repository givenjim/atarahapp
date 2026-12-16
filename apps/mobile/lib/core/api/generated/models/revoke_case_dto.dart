// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'revoke_case_dto.g.dart';

@JsonSerializable()
class RevokeCaseDto {
  const RevokeCaseDto({
    required this.reason,
  });
  
  factory RevokeCaseDto.fromJson(Map<String, Object?> json) => _$RevokeCaseDtoFromJson(json);
  
  /// The reason. The applicant will read it.
  final String reason;

  Map<String, Object?> toJson() => _$RevokeCaseDtoToJson(this);
}
