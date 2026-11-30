// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_scholarship_dto.dart';

part 'post_api_v1_admin_scholarships_id_approve_response.g.dart';

@JsonSerializable()
class PostApiV1AdminScholarshipsIdApproveResponse {
  const PostApiV1AdminScholarshipsIdApproveResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1AdminScholarshipsIdApproveResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1AdminScholarshipsIdApproveResponseFromJson(json);

  final AdminScholarshipDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1AdminScholarshipsIdApproveResponseToJson(this);
}
