// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'verification_overview_dto.dart';

part 'get_api_v1_verification_response.g.dart';

@JsonSerializable()
class GetApiV1VerificationResponse {
  const GetApiV1VerificationResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1VerificationResponse.fromJson(Map<String, Object?> json) => _$GetApiV1VerificationResponseFromJson(json);
  
  final VerificationOverviewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1VerificationResponseToJson(this);
}
