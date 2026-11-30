// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_scholarships_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminScholarshipsResponse _$GetApiV1AdminScholarshipsResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1AdminScholarshipsResponse(
  data: (json['data'] as List<dynamic>)
      .map((e) => AdminScholarshipDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1AdminScholarshipsResponseToJson(
  GetApiV1AdminScholarshipsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
