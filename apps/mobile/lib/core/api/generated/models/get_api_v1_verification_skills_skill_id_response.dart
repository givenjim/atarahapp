// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'case_view_dto.dart';

part 'get_api_v1_verification_skills_skill_id_response.g.dart';

@JsonSerializable()
class GetApiV1VerificationSkillsSkillIdResponse {
  const GetApiV1VerificationSkillsSkillIdResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1VerificationSkillsSkillIdResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1VerificationSkillsSkillIdResponseFromJson(json);

  final CaseViewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1VerificationSkillsSkillIdResponseToJson(this);
}
