// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/get_api_v1_economy_counties_code_response.dart';
import '../models/get_api_v1_economy_organisations_id_response.dart';
import '../models/get_api_v1_economy_response.dart';
import '../models/get_api_v1_economy_rising_talent_response.dart';

part 'creative_economy_client.g.dart';

@RestApi()
abstract class CreativeEconomyClient {
  factory CreativeEconomyClient(Dio dio, {String? baseUrl}) = _CreativeEconomyClient;

  @GET('/api/v1/economy')
  Future<GetApiV1EconomyResponse> overview();

  /// [county] - Three-letter county code to scope the list.
  @GET('/api/v1/economy/rising-talent')
  Future<GetApiV1EconomyRisingTalentResponse> risingTalent({
    @Query('county') String? county,
  });

  @GET('/api/v1/economy/counties/{code}')
  Future<GetApiV1EconomyCountiesCodeResponse> county({
    @Path('code') required String code,
  });

  @GET('/api/v1/economy/organisations/{id}')
  Future<GetApiV1EconomyOrganisationsIdResponse> organisation({
    @Path('id') required String id,
  });
}
