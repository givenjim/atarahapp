// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_economy_data_quality_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminEconomyDataQualityResponse
_$GetApiV1AdminEconomyDataQualityResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminEconomyDataQualityResponse(
      data: DataQualityReportDto.fromJson(json['data'] as Map<String, dynamic>),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminEconomyDataQualityResponseToJson(
  GetApiV1AdminEconomyDataQualityResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
