// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/admin_booking_refund_request_dto.dart';
import '../models/admin_cancel_booking_dto.dart';
import '../models/admin_no_show_dto.dart';
import '../models/booking_status.dart';
import '../models/decide_application_dto.dart';
import '../models/feature_mentor_dto.dart';
import '../models/feedback_visibility.dart';
import '../models/get_api_v1_admin_mentor_applications_id_response.dart';
import '../models/get_api_v1_admin_mentor_applications_response.dart';
import '../models/get_api_v1_admin_mentor_session_types_response.dart';
import '../models/get_api_v1_admin_mentors_response.dart';
import '../models/get_api_v1_admin_mentorship_bookings_id_response.dart';
import '../models/get_api_v1_admin_mentorship_bookings_response.dart';
import '../models/get_api_v1_admin_mentorship_feedback_response.dart';
import '../models/get_api_v1_admin_mentorship_payouts_report_response.dart';
import '../models/mentor_application_status.dart';
import '../models/mentor_status.dart';
import '../models/mentor_status_change_dto.dart';
import '../models/moderate_feedback_dto.dart';
import '../models/patch_api_v1_admin_mentor_session_types_id_response.dart';
import '../models/patch_api_v1_admin_mentors_id_featured_response.dart';
import '../models/post_api_v1_admin_mentor_applications_id_approve_response.dart';
import '../models/post_api_v1_admin_mentor_applications_id_reject_response.dart';
import '../models/post_api_v1_admin_mentors_id_pause_response.dart';
import '../models/post_api_v1_admin_mentors_id_remove_response.dart';
import '../models/post_api_v1_admin_mentors_id_resume_response.dart';
import '../models/post_api_v1_admin_mentorship_bookings_id_cancel_response.dart';
import '../models/post_api_v1_admin_mentorship_bookings_id_no_show_response.dart';
import '../models/post_api_v1_admin_mentorship_bookings_id_refund_response.dart';
import '../models/post_api_v1_admin_mentorship_feedback_id_hide_response.dart';
import '../models/post_api_v1_admin_mentorship_feedback_id_restore_response.dart';
import '../models/staff_session_type_dto.dart';

part 'admin_mentorship_client.g.dart';

@RestApi()
abstract class AdminMentorshipClient {
  factory AdminMentorshipClient(Dio dio, {String? baseUrl}) =
      _AdminMentorshipClient;

  @GET('/api/v1/admin/mentor-applications')
  Future<GetApiV1AdminMentorApplicationsResponse> applications({
    @Query('status') MentorApplicationStatus? status,
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
  });

  @GET('/api/v1/admin/mentor-applications/{id}')
  Future<GetApiV1AdminMentorApplicationsIdResponse> application({
    @Path('id') required String id,
  });

  @POST('/api/v1/admin/mentor-applications/{id}/approve')
  Future<PostApiV1AdminMentorApplicationsIdApproveResponse> approve({
    @Path('id') required String id,
    @Body() required DecideApplicationDto body,
  });

  @POST('/api/v1/admin/mentor-applications/{id}/reject')
  Future<PostApiV1AdminMentorApplicationsIdRejectResponse> reject({
    @Path('id') required String id,
    @Body() required DecideApplicationDto body,
  });

  @GET('/api/v1/admin/mentors')
  Future<GetApiV1AdminMentorsResponse> mentors({
    @Query('status') MentorStatus? status,
    @Query('q') String? q,
    @Query('featured') bool? featured,
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
  });

  @POST('/api/v1/admin/mentors/{id}/pause')
  Future<PostApiV1AdminMentorsIdPauseResponse> pause({
    @Path('id') required String id,
    @Body() required MentorStatusChangeDto body,
  });

  @POST('/api/v1/admin/mentors/{id}/resume')
  Future<PostApiV1AdminMentorsIdResumeResponse> resume({
    @Path('id') required String id,
    @Body() required MentorStatusChangeDto body,
  });

  @POST('/api/v1/admin/mentors/{id}/remove')
  Future<PostApiV1AdminMentorsIdRemoveResponse> remove({
    @Path('id') required String id,
    @Body() required MentorStatusChangeDto body,
  });

  @PATCH('/api/v1/admin/mentors/{id}/featured')
  Future<PatchApiV1AdminMentorsIdFeaturedResponse> feature({
    @Path('id') required String id,
    @Body() required FeatureMentorDto body,
  });

  @GET('/api/v1/admin/mentor-session-types')
  Future<GetApiV1AdminMentorSessionTypesResponse> sessionTypes({
    @Query('mentorId') String? mentorId,
    @Query('disabledByStaff') bool? disabledByStaff,
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
  });

  @PATCH('/api/v1/admin/mentor-session-types/{id}')
  Future<PatchApiV1AdminMentorSessionTypesIdResponse> setDisabled({
    @Path('id') required String id,
    @Body() required StaffSessionTypeDto body,
  });

  /// [cancellations] - Only cancelled, declined and no-show bookings.
  ///
  /// [mentorId] - Mentor profile id.
  ///
  /// [from] - Session starts on or after.
  ///
  /// [to] - Session starts before.
  @GET('/api/v1/admin/mentorship/bookings')
  Future<GetApiV1AdminMentorshipBookingsResponse> list({
    @Query('status') BookingStatus? status,
    @Query('cancellations') bool? cancellations,
    @Query('mentorId') String? mentorId,
    @Query('menteeId') String? menteeId,
    @Query('from') String? from,
    @Query('to') String? to,
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
  });

  @GET('/api/v1/admin/mentorship/bookings/{id}')
  Future<GetApiV1AdminMentorshipBookingsIdResponse> detail({
    @Path('id') required String id,
  });

  @POST('/api/v1/admin/mentorship/bookings/{id}/cancel')
  Future<PostApiV1AdminMentorshipBookingsIdCancelResponse> cancel({
    @Path('id') required String id,
    @Body() required AdminCancelBookingDto body,
  });

  @POST('/api/v1/admin/mentorship/bookings/{id}/no-show')
  Future<PostApiV1AdminMentorshipBookingsIdNoShowResponse> noShow({
    @Path('id') required String id,
    @Body() required AdminNoShowDto body,
  });

  @POST('/api/v1/admin/mentorship/bookings/{id}/refund')
  Future<PostApiV1AdminMentorshipBookingsIdRefundResponse> refund({
    @Path('id') required String id,
    @Body() required AdminBookingRefundRequestDto body,
  });

  /// [from] - Earnings recorded on or after (default: 30 days ago).
  ///
  /// [to] - Earnings recorded before (default: now).
  @GET('/api/v1/admin/mentorship/payouts/report')
  Future<GetApiV1AdminMentorshipPayoutsReportResponse> payoutReport({
    @Query('from') String? from,
    @Query('to') String? to,
  });

  /// [from] - Earnings recorded on or after (default: 30 days ago).
  ///
  /// [to] - Earnings recorded before (default: now).
  @GET('/api/v1/admin/mentorship/payouts/report.csv')
  Future<String> payoutCsv({
    @Query('from') String? from,
    @Query('to') String? to,
  });

  @GET('/api/v1/admin/mentorship/feedback')
  Future<GetApiV1AdminMentorshipFeedbackResponse> feedback({
    @Query('visibility') FeedbackVisibility? visibility,
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
  });

  /// null.
  ///
  /// The name has been replaced because it contains a keyword. Original name: `hide`.
  @POST('/api/v1/admin/mentorship/feedback/{id}/hide')
  Future<PostApiV1AdminMentorshipFeedbackIdHideResponse>
  postApiV1AdminMentorshipFeedbackIdHide({
    @Path('id') required String id,
    @Body() required ModerateFeedbackDto body,
  });

  @POST('/api/v1/admin/mentorship/feedback/{id}/restore')
  Future<PostApiV1AdminMentorshipFeedbackIdRestoreResponse> restore({
    @Path('id') required String id,
    @Body() required ModerateFeedbackDto body,
  });
}
