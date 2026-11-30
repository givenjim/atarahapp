// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_scholarships_id_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminScholarshipsIdResponse
_$GetApiV1AdminScholarshipsIdResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminScholarshipsIdResponse(
      data: AdminScholarshipDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminScholarshipsIdResponseToJson(
  GetApiV1AdminScholarshipsIdResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
