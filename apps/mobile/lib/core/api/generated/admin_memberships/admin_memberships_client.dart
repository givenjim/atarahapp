// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/decide_scholarship_dto.dart';
import '../models/extend_membership_dto.dart';
import '../models/get_api_v1_admin_membership_plan_response.dart';
import '../models/get_api_v1_admin_memberships_id_response.dart';
import '../models/get_api_v1_admin_memberships_report_response.dart';
import '../models/get_api_v1_admin_memberships_response.dart';
import '../models/get_api_v1_admin_scholarships_id_evidence_response.dart';
import '../models/get_api_v1_admin_scholarships_id_response.dart';
import '../models/get_api_v1_admin_scholarships_response.dart';
import '../models/grant_membership_dto.dart';
import '../models/post_api_v1_admin_memberships_grant_response.dart';
import '../models/post_api_v1_admin_memberships_id_extend_response.dart';
import '../models/post_api_v1_admin_memberships_id_revoke_response.dart';
import '../models/post_api_v1_admin_scholarships_id_approve_response.dart';
import '../models/post_api_v1_admin_scholarships_id_reject_response.dart';
import '../models/put_api_v1_admin_membership_plan_price_response.dart';
import '../models/reason_dto.dart';
import '../models/set_plan_price_dto.dart';
import '../models/source.dart';
import '../models/status5.dart';
import '../models/status6.dart';

part 'admin_memberships_client.g.dart';

@RestApi()
abstract class AdminMembershipsClient {
  factory AdminMembershipsClient(Dio dio, {String? baseUrl}) =
      _AdminMembershipsClient;

  /// [q] - Name, email or phone.
  @GET('/api/v1/admin/memberships')
  Future<GetApiV1AdminMembershipsResponse> list({
    @Query('q') String? q,
    @Query('status') Status5? status,
    @Query('source') Source? source,
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
  });

  @GET('/api/v1/admin/memberships/report')
  Future<GetApiV1AdminMembershipsReportResponse> report();

  @GET('/api/v1/admin/memberships/{id}')
  Future<GetApiV1AdminMembershipsIdResponse> detail({
    @Path('id') required String id,
  });

  @POST('/api/v1/admin/memberships/grant')
  Future<PostApiV1AdminMembershipsGrantResponse> grant({
    @Body() required GrantMembershipDto body,
  });

  @POST('/api/v1/admin/memberships/{id}/revoke')
  Future<PostApiV1AdminMembershipsIdRevokeResponse> revoke({
    @Path('id') required String id,
    @Body() required ReasonDto body,
  });

  @POST('/api/v1/admin/memberships/{id}/extend')
  Future<PostApiV1AdminMembershipsIdExtendResponse> extend({
    @Path('id') required String id,
    @Body() required ExtendMembershipDto body,
  });

  @GET('/api/v1/admin/membership-plan')
  Future<GetApiV1AdminMembershipPlanResponse> plan();

  @PUT('/api/v1/admin/membership-plan/price')
  Future<PutApiV1AdminMembershipPlanPriceResponse> setPrice({
    @Body() required SetPlanPriceDto body,
  });

  @GET('/api/v1/admin/scholarships')
  Future<GetApiV1AdminScholarshipsResponse> scholarshipList({
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
    @Query('status') Status6? status = Status6.submitted,
  });

  @GET('/api/v1/admin/scholarships/{id}')
  Future<GetApiV1AdminScholarshipsIdResponse> scholarship({
    @Path('id') required String id,
  });

  @GET('/api/v1/admin/scholarships/{id}/evidence')
  Future<GetApiV1AdminScholarshipsIdEvidenceResponse> evidence({
    @Path('id') required String id,
  });

  @POST('/api/v1/admin/scholarships/{id}/approve')
  Future<PostApiV1AdminScholarshipsIdApproveResponse> approve({
    @Path('id') required String id,
    @Body() required DecideScholarshipDto body,
  });

  @POST('/api/v1/admin/scholarships/{id}/reject')
  Future<PostApiV1AdminScholarshipsIdRejectResponse> reject({
    @Path('id') required String id,
    @Body() required DecideScholarshipDto body,
  });
}
