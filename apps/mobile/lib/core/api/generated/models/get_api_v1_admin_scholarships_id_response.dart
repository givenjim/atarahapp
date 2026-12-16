// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'admin_scholarship_dto.dart';

part 'get_api_v1_admin_scholarships_id_response.g.dart';

@JsonSerializable()
class GetApiV1AdminScholarshipsIdResponse {
  const GetApiV1AdminScholarshipsIdResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1AdminScholarshipsIdResponse.fromJson(Map<String, Object?> json) => _$GetApiV1AdminScholarshipsIdResponseFromJson(json);
  
  final AdminScholarshipDto data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1AdminScholarshipsIdResponseToJson(this);
}
