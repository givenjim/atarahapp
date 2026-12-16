// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'respond_reference_dto.g.dart';

@JsonSerializable()
class RespondReferenceDto {
  const RespondReferenceDto({
    required this.confirm,
    this.comment,
  });
  
  factory RespondReferenceDto.fromJson(Map<String, Object?> json) => _$RespondReferenceDtoFromJson(json);
  
  /// True when the referee confirms they know the applicant in the stated relationship.
  final bool confirm;

  /// A sentence or two about the work. Seen by the reviewer only.
  final String? comment;

  Map<String, Object?> toJson() => _$RespondReferenceDtoToJson(this);
}
