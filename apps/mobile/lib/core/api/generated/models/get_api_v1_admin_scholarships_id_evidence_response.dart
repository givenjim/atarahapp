// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'scholarship_evidence_url_dto.dart';

part 'get_api_v1_admin_scholarships_id_evidence_response.g.dart';

@JsonSerializable()
class GetApiV1AdminScholarshipsIdEvidenceResponse {
  const GetApiV1AdminScholarshipsIdEvidenceResponse({
    required this.data,
    this.meta,
  });

  factory GetApiV1AdminScholarshipsIdEvidenceResponse.fromJson(
    Map<String, Object?> json,
  ) => _$GetApiV1AdminScholarshipsIdEvidenceResponseFromJson(json);

  final ScholarshipEvidenceUrlDto data;
  final dynamic meta;

  Map<String, Object?> toJson() =>
      _$GetApiV1AdminScholarshipsIdEvidenceResponseToJson(this);
}
