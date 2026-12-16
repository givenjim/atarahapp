// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_case_row_dto.dart';

part 'get_api_v1_admin_verification_cases_response.g.dart';

@JsonSerializable()
class GetApiV1AdminVerificationCasesResponse {
  const GetApiV1AdminVerificationCasesResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminVerificationCasesResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminVerificationCasesResponseFromJson(json);
  
  final List<AdminCaseRowDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminVerificationCasesResponseToJson(this);
}
