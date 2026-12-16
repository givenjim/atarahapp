// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/complete_access_review_dto.dart';
import '../models/get_api_v1_admin_security_abuse_alerts_response.dart';
import '../models/get_api_v1_admin_security_access_review_response.dart';
import '../models/post_api_v1_admin_security_access_review_complete_response.dart';

part 'admin_security_client.g.dart';

@RestApi()
abstract class AdminSecurityClient {
  factory AdminSecurityClient(Dio dio, {String? baseUrl}) = _AdminSecurityClient;

  @GET('/api/v1/admin/security/access-review')
  Future<GetApiV1AdminSecurityAccessReviewResponse> accessReview();

  @POST('/api/v1/admin/security/access-review/complete')
  Future<PostApiV1AdminSecurityAccessReviewCompleteResponse> completeReview({
    @Body() required CompleteAccessReviewDto body,
  });

  @GET('/api/v1/admin/security/abuse-alerts')
  Future<GetApiV1AdminSecurityAbuseAlertsResponse> abuseAlerts({
    @Query('limit') num? limit = 50,
  });
}
