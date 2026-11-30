// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_case_detail_dto.dart';

part 'get_api_v1_admin_verification_cases_id_response.g.dart';

@JsonSerializable()
class GetApiV1AdminVerificationCasesIdResponse {
  const GetApiV1AdminVerificationCasesIdResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1AdminVerificationCasesIdResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1AdminVerificationCasesIdResponseFromJson(json);

  final AdminCaseDetailDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1AdminVerificationCasesIdResponseToJson(this);
}
