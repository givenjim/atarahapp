// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'consent_overview_dto.dart';

part 'post_api_v1_me_consents_response.g.dart';

@JsonSerializable()
class PostApiV1MeConsentsResponse {
  const PostApiV1MeConsentsResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1MeConsentsResponse.fromJson(Map<String, Object?> json) => _$PostApiV1MeConsentsResponseFromJson(json);
  
  final ConsentOverviewDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1MeConsentsResponseToJson(this);
}
