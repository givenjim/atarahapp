// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_me_consents_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1MeConsentsResponse _$GetApiV1MeConsentsResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1MeConsentsResponse(
  data: ConsentOverviewDto.fromJson(json['data'] as Map<String, dynamic>),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1MeConsentsResponseToJson(
  GetApiV1MeConsentsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
