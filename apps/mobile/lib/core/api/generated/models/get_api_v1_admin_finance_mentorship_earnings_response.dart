// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'mentorship_earnings_dto.dart';

part 'get_api_v1_admin_finance_mentorship_earnings_response.g.dart';

@JsonSerializable()
class GetApiV1AdminFinanceMentorshipEarningsResponse {
  const GetApiV1AdminFinanceMentorshipEarningsResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1AdminFinanceMentorshipEarningsResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1AdminFinanceMentorshipEarningsResponseFromJson(json);

  final MentorshipEarningsDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1AdminFinanceMentorshipEarningsResponseToJson(this);
}
