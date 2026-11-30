// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'post_api_v1_me_scholarship_evidence_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PostApiV1MeScholarshipEvidenceResponse
_$PostApiV1MeScholarshipEvidenceResponseFromJson(Map<String, dynamic> json) =>
    PostApiV1MeScholarshipEvidenceResponse(
      data: ScholarshipEvidenceUploadResultDto.fromJson(
        json['data'] as Map<String, dynamic>,
      ),
      meta: json['meta'],
    );

Map<String, dynamic> _$PostApiV1MeScholarshipEvidenceResponseToJson(
  PostApiV1MeScholarshipEvidenceResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
