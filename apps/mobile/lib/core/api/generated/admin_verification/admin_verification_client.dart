// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/approve_case_dto.dart';
import '../models/assigned.dart';
import '../models/get_api_v1_admin_verification_cases_id_response.dart';
import '../models/get_api_v1_admin_verification_cases_response.dart';
import '../models/get_api_v1_admin_verification_sla_response.dart';
import '../models/get_api_v1_admin_verification_summary_response.dart';
import '../models/post_api_v1_admin_verification_cases_id_approve_response.dart';
import '../models/post_api_v1_admin_verification_cases_id_claim_response.dart';
import '../models/post_api_v1_admin_verification_cases_id_evidence_evidence_id_access_response.dart';
import '../models/post_api_v1_admin_verification_cases_id_reject_response.dart';
import '../models/post_api_v1_admin_verification_cases_id_release_response.dart';
import '../models/post_api_v1_admin_verification_cases_id_request_info_response.dart';
import '../models/post_api_v1_admin_verification_cases_id_revoke_response.dart';
import '../models/reject_case_dto.dart';
import '../models/request_info_dto.dart';
import '../models/revoke_case_dto.dart';
import '../models/verification_status.dart';
import '../models/verification_subject_type.dart';

part 'admin_verification_client.g.dart';

@RestApi()
abstract class AdminVerificationClient {
  factory AdminVerificationClient(Dio dio, {String? baseUrl}) =
      _AdminVerificationClient;

  @GET('/api/v1/admin/verification/summary')
  Future<GetApiV1AdminVerificationSummaryResponse> verificationSummary();

  @GET('/api/v1/admin/verification/sla')
  Future<GetApiV1AdminVerificationSlaResponse> verificationSla();

  /// [overdue] - Only cases past their service-level date.
  @GET('/api/v1/admin/verification/cases')
  Future<GetApiV1AdminVerificationCasesResponse> verificationCases({
    @Query('type') VerificationSubjectType? type,
    @Query('status') VerificationStatus? status,
    @Query('overdue') bool? overdue,
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
    @Query('assigned') Assigned? assigned = Assigned.any,
  });

  @GET('/api/v1/admin/verification/cases/{id}')
  Future<GetApiV1AdminVerificationCasesIdResponse> verificationCaseDetail({
    @Path('id') required String id,
  });

  @POST('/api/v1/admin/verification/cases/{id}/claim')
  Future<PostApiV1AdminVerificationCasesIdClaimResponse> claimVerificationCase({
    @Path('id') required String id,
  });

  @POST('/api/v1/admin/verification/cases/{id}/release')
  Future<PostApiV1AdminVerificationCasesIdReleaseResponse>
  releaseVerificationCase({@Path('id') required String id});

  @POST('/api/v1/admin/verification/cases/{id}/evidence/{evidenceId}/access')
  Future<PostApiV1AdminVerificationCasesIdEvidenceEvidenceIdAccessResponse>
  verificationEvidenceAccess({
    @Path('id') required String id,
    @Path('evidenceId') required String evidenceId,
  });

  @POST('/api/v1/admin/verification/cases/{id}/approve')
  Future<PostApiV1AdminVerificationCasesIdApproveResponse>
  approveVerificationCase({
    @Path('id') required String id,
    @Body() required ApproveCaseDto body,
  });

  @POST('/api/v1/admin/verification/cases/{id}/reject')
  Future<PostApiV1AdminVerificationCasesIdRejectResponse>
  rejectVerificationCase({
    @Path('id') required String id,
    @Body() required RejectCaseDto body,
  });

  @POST('/api/v1/admin/verification/cases/{id}/request-info')
  Future<PostApiV1AdminVerificationCasesIdRequestInfoResponse>
  requestVerificationInfo({
    @Path('id') required String id,
    @Body() required RequestInfoDto body,
  });

  @POST('/api/v1/admin/verification/cases/{id}/revoke')
  Future<PostApiV1AdminVerificationCasesIdRevokeResponse> revokeVerification({
    @Path('id') required String id,
    @Body() required RevokeCaseDto body,
  });
}
