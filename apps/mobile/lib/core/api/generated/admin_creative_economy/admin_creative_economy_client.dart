// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/create_rising_talent_dto.dart';
import '../models/end_rising_talent_dto.dart';
import '../models/get_api_v1_admin_economy_data_quality_response.dart';
import '../models/get_api_v1_admin_economy_organisations_id_response.dart';
import '../models/get_api_v1_admin_economy_organisations_response.dart';
import '../models/get_api_v1_admin_economy_rising_talent_response.dart';
import '../models/get_api_v1_admin_economy_stats_response.dart';
import '../models/import_csv_dto.dart';
import '../models/organisation_fields_dto.dart';
import '../models/organisation_status.dart';
import '../models/organisation_type.dart';
import '../models/patch_api_v1_admin_economy_organisations_id_response.dart';
import '../models/post_api_v1_admin_economy_organisations_id_archive_response.dart';
import '../models/post_api_v1_admin_economy_organisations_id_publish_response.dart';
import '../models/post_api_v1_admin_economy_organisations_import_preview_response.dart';
import '../models/post_api_v1_admin_economy_organisations_import_response.dart';
import '../models/post_api_v1_admin_economy_organisations_response.dart';
import '../models/post_api_v1_admin_economy_rising_talent_response.dart';
import '../models/post_api_v1_admin_economy_stats_refresh_response.dart';
import '../models/update_organisation_dto.dart';

part 'admin_creative_economy_client.g.dart';

@RestApi()
abstract class AdminCreativeEconomyClient {
  factory AdminCreativeEconomyClient(Dio dio, {String? baseUrl}) = _AdminCreativeEconomyClient;

  @POST('/api/v1/admin/economy/organisations/import/preview')
  Future<PostApiV1AdminEconomyOrganisationsImportPreviewResponse> previewImport({
    @Body() required ImportCsvDto body,
  });

  @POST('/api/v1/admin/economy/organisations/import')
  Future<PostApiV1AdminEconomyOrganisationsImportResponse> commitImport({
    @Body() required ImportCsvDto body,
  });

  @GET('/api/v1/admin/economy/organisations')
  Future<GetApiV1AdminEconomyOrganisationsResponse> list({
    @Query('q') String? q,
    @Query('status') OrganisationStatus? status,
    @Query('type') OrganisationType? type,
    @Query('countyId') String? countyId,
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
  });

  @POST('/api/v1/admin/economy/organisations')
  Future<PostApiV1AdminEconomyOrganisationsResponse> create({
    @Body() required OrganisationFieldsDto body,
  });

  /// null.
  ///
  /// The name has been replaced because it contains a keyword. Original name: `get`.
  @GET('/api/v1/admin/economy/organisations/{id}')
  Future<GetApiV1AdminEconomyOrganisationsIdResponse> getApiV1AdminEconomyOrganisationsId({
    @Path('id') required String id,
  });

  @PATCH('/api/v1/admin/economy/organisations/{id}')
  Future<PatchApiV1AdminEconomyOrganisationsIdResponse> update({
    @Path('id') required String id,
    @Body() required UpdateOrganisationDto body,
  });

  @POST('/api/v1/admin/economy/organisations/{id}/publish')
  Future<PostApiV1AdminEconomyOrganisationsIdPublishResponse> publish({
    @Path('id') required String id,
  });

  @POST('/api/v1/admin/economy/organisations/{id}/archive')
  Future<PostApiV1AdminEconomyOrganisationsIdArchiveResponse> archive({
    @Path('id') required String id,
  });

  /// [active] - true (default) lists active picks; false lists ended ones.
  @GET('/api/v1/admin/economy/rising-talent')
  Future<GetApiV1AdminEconomyRisingTalentResponse> listPicks({
    @Query('active') bool? active,
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
  });

  @POST('/api/v1/admin/economy/rising-talent')
  Future<PostApiV1AdminEconomyRisingTalentResponse> addPick({
    @Body() required CreateRisingTalentDto body,
  });

  @DELETE('/api/v1/admin/economy/rising-talent/{id}')
  Future<void> endPick({
    @Path('id') required String id,
    @Body() required EndRisingTalentDto body,
  });

  @GET('/api/v1/admin/economy/stats')
  Future<GetApiV1AdminEconomyStatsResponse> stats();

  @POST('/api/v1/admin/economy/stats/refresh')
  Future<PostApiV1AdminEconomyStatsRefreshResponse> refresh();

  @GET('/api/v1/admin/economy/data-quality')
  Future<GetApiV1AdminEconomyDataQualityResponse> dataQuality();
}
