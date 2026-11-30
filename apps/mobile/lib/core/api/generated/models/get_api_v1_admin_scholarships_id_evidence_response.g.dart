// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_scholarships_id_evidence_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminScholarshipsIdEvidenceResponse
_$GetApiV1AdminScholarshipsIdEvidenceResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminScholarshipsIdEvidenceResponse(
  data: ScholarshipEvidenceUrlDto.fromJson(
    json['data'] as Map<String, dynamic>,
  ),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminScholarshipsIdEvidenceResponseToJson(
  GetApiV1AdminScholarshipsIdEvidenceResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
