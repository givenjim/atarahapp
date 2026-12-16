// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_admin_economy_rising_talent_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1AdminEconomyRisingTalentResponse
_$GetApiV1AdminEconomyRisingTalentResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1AdminEconomyRisingTalentResponse(
      data: (json['data'] as List<dynamic>)
          .map((e) => AdminRisingTalentDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1AdminEconomyRisingTalentResponseToJson(
  GetApiV1AdminEconomyRisingTalentResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
