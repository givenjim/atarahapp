// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_economy_rising_talent_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1EconomyRisingTalentResponse
_$GetApiV1EconomyRisingTalentResponseFromJson(Map<String, dynamic> json) =>
    GetApiV1EconomyRisingTalentResponse(
      data: (json['data'] as List<dynamic>)
          .map((e) => CreativeCardDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      meta: json['meta'],
    );

Map<String, dynamic> _$GetApiV1EconomyRisingTalentResponseToJson(
  GetApiV1EconomyRisingTalentResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
