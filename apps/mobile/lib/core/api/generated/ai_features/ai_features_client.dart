// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/ai_tone_dto.dart';
import '../models/apply_bio_dto.dart';
import '../models/apply_project_description_dto.dart';
import '../models/post_api_v1_ai_bio_apply_response.dart';
import '../models/post_api_v1_ai_bio_draft_response.dart';
import '../models/post_api_v1_ai_bio_improve_response.dart';
import '../models/post_api_v1_ai_learn_next_response.dart';
import '../models/post_api_v1_ai_opportunities_id_explain_response.dart';
import '../models/post_api_v1_ai_opportunities_id_prepare_response.dart';
import '../models/post_api_v1_ai_projects_id_apply_response.dart';
import '../models/post_api_v1_ai_projects_id_describe_response.dart';
import '../models/prepare_dto.dart';

part 'ai_features_client.g.dart';

@RestApi()
abstract class AiFeaturesClient {
  factory AiFeaturesClient(Dio dio, {String? baseUrl}) = _AiFeaturesClient;

  @POST('/api/v1/ai/bio/improve')
  Future<PostApiV1AiBioImproveResponse> improveBio({
    @Body() required AiToneDto body,
  });

  @POST('/api/v1/ai/bio/draft')
  Future<PostApiV1AiBioDraftResponse> draftBio({
    @Body() required AiToneDto body,
  });

  @POST('/api/v1/ai/bio/apply')
  Future<PostApiV1AiBioApplyResponse> applyBio({
    @Body() required ApplyBioDto body,
  });

  @POST('/api/v1/ai/projects/{id}/describe')
  Future<PostApiV1AiProjectsIdDescribeResponse> describeProject({
    @Path('id') required String id,
    @Body() required AiToneDto body,
  });

  @POST('/api/v1/ai/projects/{id}/apply')
  Future<PostApiV1AiProjectsIdApplyResponse> applyProject({
    @Path('id') required String id,
    @Body() required ApplyProjectDescriptionDto body,
  });

  @POST('/api/v1/ai/opportunities/{id}/explain')
  Future<PostApiV1AiOpportunitiesIdExplainResponse> explain({
    @Path('id') required String id,
  });

  @POST('/api/v1/ai/opportunities/{id}/prepare')
  Future<PostApiV1AiOpportunitiesIdPrepareResponse> prepare({
    @Path('id') required String id,
    @Body() required PrepareDto body,
  });

  @POST('/api/v1/ai/learn/next')
  Future<PostApiV1AiLearnNextResponse> learnNext();
}
