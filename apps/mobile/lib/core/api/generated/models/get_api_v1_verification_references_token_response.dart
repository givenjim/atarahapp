// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'reference_request_dto.dart';

part 'get_api_v1_verification_references_token_response.g.dart';

@JsonSerializable()
class GetApiV1VerificationReferencesTokenResponse {
  const GetApiV1VerificationReferencesTokenResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1VerificationReferencesTokenResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1VerificationReferencesTokenResponseFromJson(json);

  final ReferenceRequestDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1VerificationReferencesTokenResponseToJson(this);
}
