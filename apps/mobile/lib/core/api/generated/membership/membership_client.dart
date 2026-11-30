// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/apply_scholarship_dto.dart';
import '../models/post_api_v1_me_membership_cancel_response.dart';
import '../models/post_api_v1_me_membership_resume_response.dart';
import '../models/post_api_v1_me_scholarship_evidence_response.dart';
import '../models/post_api_v1_me_scholarship_response.dart';
import '../models/post_api_v1_me_scholarship_withdraw_response.dart';
import '../models/scholarship_evidence_upload_dto.dart';

part 'membership_client.g.dart';

@RestApi()
abstract class MembershipClient {
  factory MembershipClient(Dio dio, {String? baseUrl}) = _MembershipClient;

  @POST('/api/v1/me/membership/cancel')
  Future<PostApiV1MeMembershipCancelResponse> cancel();

  @POST('/api/v1/me/membership/resume')
  Future<PostApiV1MeMembershipResumeResponse> resume();

  @POST('/api/v1/me/scholarship')
  Future<PostApiV1MeScholarshipResponse> apply({
    @Body() required ApplyScholarshipDto body,
  });

  @POST('/api/v1/me/scholarship/withdraw')
  Future<PostApiV1MeScholarshipWithdrawResponse> withdraw();

  @POST('/api/v1/me/scholarship/evidence')
  Future<PostApiV1MeScholarshipEvidenceResponse> evidence({
    @Body() required ScholarshipEvidenceUploadDto body,
  });
}
