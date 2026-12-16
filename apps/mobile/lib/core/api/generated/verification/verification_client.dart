// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/add_evidence_dto.dart';
import '../models/add_reference_dto.dart';
import '../models/delete_api_v1_verification_cases_id_evidence_evidence_id_response.dart';
import '../models/get_api_v1_verification_cases_id_response.dart';
import '../models/get_api_v1_verification_creative_response.dart';
import '../models/get_api_v1_verification_references_token_response.dart';
import '../models/get_api_v1_verification_response.dart';
import '../models/get_api_v1_verification_skills_skill_id_response.dart';
import '../models/post_api_v1_verification_cases_id_evidence_response.dart';
import '../models/post_api_v1_verification_cases_id_references_reference_id_resend_response.dart';
import '../models/post_api_v1_verification_cases_id_references_response.dart';
import '../models/post_api_v1_verification_cases_id_submit_response.dart';
import '../models/post_api_v1_verification_cases_id_uploads_response.dart';
import '../models/post_api_v1_verification_creative_start_response.dart';
import '../models/post_api_v1_verification_skills_skill_id_start_response.dart';
import '../models/respond_reference_dto.dart';
import '../models/upload_evidence_file_dto.dart';

part 'verification_client.g.dart';

@RestApi()
abstract class VerificationClient {
  factory VerificationClient(Dio dio, {String? baseUrl}) = _VerificationClient;

  @GET('/api/v1/verification')
  Future<GetApiV1VerificationResponse> verificationOverview();

  @GET('/api/v1/verification/creative')
  Future<GetApiV1VerificationCreativeResponse> verificationCreative();

  @POST('/api/v1/verification/creative/start')
  Future<PostApiV1VerificationCreativeStartResponse> startCreativeVerification();

  @GET('/api/v1/verification/skills/{skillId}')
  Future<GetApiV1VerificationSkillsSkillIdResponse> verificationSkill({
    @Path('skillId') required String skillId,
  });

  @POST('/api/v1/verification/skills/{skillId}/start')
  Future<PostApiV1VerificationSkillsSkillIdStartResponse> startSkillVerification({
    @Path('skillId') required String skillId,
  });

  @GET('/api/v1/verification/cases/{id}')
  Future<GetApiV1VerificationCasesIdResponse> verificationCase({
    @Path('id') required String id,
  });

  @POST('/api/v1/verification/cases/{id}/uploads')
  Future<PostApiV1VerificationCasesIdUploadsResponse> requestEvidenceUpload({
    @Path('id') required String id,
    @Body() required UploadEvidenceFileDto body,
  });

  @POST('/api/v1/verification/cases/{id}/evidence')
  Future<PostApiV1VerificationCasesIdEvidenceResponse> addVerificationEvidence({
    @Path('id') required String id,
    @Body() required AddEvidenceDto body,
  });

  @DELETE('/api/v1/verification/cases/{id}/evidence/{evidenceId}')
  Future<DeleteApiV1VerificationCasesIdEvidenceEvidenceIdResponse> removeVerificationEvidence({
    @Path('id') required String id,
    @Path('evidenceId') required String evidenceId,
  });

  @POST('/api/v1/verification/cases/{id}/references')
  Future<PostApiV1VerificationCasesIdReferencesResponse> addVerificationReference({
    @Path('id') required String id,
    @Body() required AddReferenceDto body,
  });

  @POST('/api/v1/verification/cases/{id}/references/{referenceId}/resend')
  Future<PostApiV1VerificationCasesIdReferencesReferenceIdResendResponse> resendVerificationReference({
    @Path('id') required String id,
    @Path('referenceId') required String referenceId,
  });

  @POST('/api/v1/verification/cases/{id}/submit')
  Future<PostApiV1VerificationCasesIdSubmitResponse> submitVerification({
    @Path('id') required String id,
  });

  @GET('/api/v1/verification/references/{token}')
  Future<GetApiV1VerificationReferencesTokenResponse> verificationReferenceRequest({
    @Path('token') required String token,
  });

  @POST('/api/v1/verification/references/{token}/respond')
  Future<void> respondToVerificationReference({
    @Path('token') required String token,
    @Body() required RespondReferenceDto body,
  });
}
