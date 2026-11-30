// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_scholarship_dto.dart';

part 'post_api_v1_admin_scholarships_id_reject_response.g.dart';

@JsonSerializable()
class PostApiV1AdminScholarshipsIdRejectResponse {
  const PostApiV1AdminScholarshipsIdRejectResponse({
    required this.data,
    this.meta,
  });

  factory PostApiV1AdminScholarshipsIdRejectResponse.fromJson(
    Map<String, Object?> json,
  ) => _$PostApiV1AdminScholarshipsIdRejectResponseFromJson(json);

  final AdminScholarshipDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$PostApiV1AdminScholarshipsIdRejectResponseToJson(this);
}
