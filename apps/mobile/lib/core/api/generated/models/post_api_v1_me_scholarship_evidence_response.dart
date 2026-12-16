// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'scholarship_evidence_upload_result_dto.dart';

part 'post_api_v1_me_scholarship_evidence_response.g.dart';

@JsonSerializable()
class PostApiV1MeScholarshipEvidenceResponse {
  const PostApiV1MeScholarshipEvidenceResponse({
    required this.data,
    this.meta,
  });
  
  factory PostApiV1MeScholarshipEvidenceResponse.fromJson(Map<String, Object?> json) => _$PostApiV1MeScholarshipEvidenceResponseFromJson(json);
  
  final ScholarshipEvidenceUploadResultDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$PostApiV1MeScholarshipEvidenceResponseToJson(this);
}
