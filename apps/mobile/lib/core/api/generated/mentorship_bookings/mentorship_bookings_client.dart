// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/booking_feedback_dto.dart';
import '../models/cancel_booking_dto.dart';
import '../models/create_booking_dto.dart';
import '../models/get_api_v1_mentorship_bookings_id_response.dart';
import '../models/get_api_v1_mentorship_bookings_response.dart';
import '../models/get_api_v1_mentorship_my_mentors_response.dart';
import '../models/get_api_v1_mentorship_payments_response.dart';
import '../models/post_api_v1_mentorship_bookings_id_cancel_response.dart';
import '../models/post_api_v1_mentorship_bookings_id_feedback_response.dart';
import '../models/post_api_v1_mentorship_bookings_id_reschedule_response.dart';
import '../models/post_api_v1_mentorship_bookings_response.dart';
import '../models/reschedule_booking_dto.dart';
import '../models/tab3.dart';

part 'mentorship_bookings_client.g.dart';

@RestApi()
abstract class MentorshipBookingsClient {
  factory MentorshipBookingsClient(Dio dio, {String? baseUrl}) = _MentorshipBookingsClient;

  /// [idempotencyKey] - A fresh UUID per booking attempt.
  @POST('/api/v1/mentorship/bookings')
  Future<PostApiV1MentorshipBookingsResponse> create({
    @Header('Idempotency-Key') required String idempotencyKey,
    @Body() required CreateBookingDto body,
  });

  @GET('/api/v1/mentorship/bookings')
  Future<GetApiV1MentorshipBookingsResponse> list({
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
    @Query('tab') Tab3? tab = Tab3.upcoming,
  });

  @GET('/api/v1/mentorship/payments')
  Future<GetApiV1MentorshipPaymentsResponse> payments({
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
  });

  @GET('/api/v1/mentorship/my-mentors')
  Future<GetApiV1MentorshipMyMentorsResponse> yourMentors();

  /// null.
  ///
  /// The name has been replaced because it contains a keyword. Original name: `get`.
  @GET('/api/v1/mentorship/bookings/{id}')
  Future<GetApiV1MentorshipBookingsIdResponse> getApiV1MentorshipBookingsId({
    @Path('id') required String id,
  });

  @POST('/api/v1/mentorship/bookings/{id}/cancel')
  Future<PostApiV1MentorshipBookingsIdCancelResponse> cancel({
    @Path('id') required String id,
    @Body() required CancelBookingDto body,
  });

  @POST('/api/v1/mentorship/bookings/{id}/reschedule')
  Future<PostApiV1MentorshipBookingsIdRescheduleResponse> reschedule({
    @Path('id') required String id,
    @Body() required RescheduleBookingDto body,
  });

  @POST('/api/v1/mentorship/bookings/{id}/feedback')
  Future<PostApiV1MentorshipBookingsIdFeedbackResponse> feedback({
    @Path('id') required String id,
    @Body() required BookingFeedbackDto body,
  });

  @GET('/api/v1/mentorship/bookings/{id}/calendar')
  Future<String> calendar({
    @Path('id') required String id,
  });
}
