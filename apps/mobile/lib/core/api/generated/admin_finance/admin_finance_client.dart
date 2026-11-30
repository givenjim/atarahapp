// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/get_api_v1_admin_finance_failed_payments_response.dart';
import '../models/get_api_v1_admin_finance_membership_revenue_response.dart';
import '../models/get_api_v1_admin_finance_mentorship_earnings_response.dart';
import '../models/get_api_v1_admin_finance_payouts_response.dart';
import '../models/get_api_v1_admin_finance_summary_response.dart';
import '../models/kind3.dart';
import '../models/post_api_v1_admin_finance_reconciliation_response.dart';
import '../models/purpose.dart';
import '../models/reconcile_request_dto.dart';

part 'admin_finance_client.g.dart';

@RestApi()
abstract class AdminFinanceClient {
  factory AdminFinanceClient(Dio dio, {String? baseUrl}) = _AdminFinanceClient;

  /// [from] - Recorded on or after (default: 30 days ago).
  ///
  /// [to] - Recorded before (default: now). At most 366 days from `from`.
  @GET('/api/v1/admin/finance/summary')
  Future<GetApiV1AdminFinanceSummaryResponse> summary({
    @Query('from') String? from,
    @Query('to') String? to,
  });

  /// [from] - Recorded on or after (default: 30 days ago).
  ///
  /// [to] - Recorded before (default: now). At most 366 days from `from`.
  @GET('/api/v1/admin/finance/membership-revenue')
  Future<GetApiV1AdminFinanceMembershipRevenueResponse> membershipRevenue({
    @Query('from') String? from,
    @Query('to') String? to,
  });

  /// [from] - Recorded on or after (default: 30 days ago).
  ///
  /// [to] - Recorded before (default: now). At most 366 days from `from`.
  @GET('/api/v1/admin/finance/mentorship-earnings')
  Future<GetApiV1AdminFinanceMentorshipEarningsResponse> mentorshipEarnings({
    @Query('from') String? from,
    @Query('to') String? to,
  });

  /// [from] - Earnings recorded on or after (default: 30 days ago).
  ///
  /// [to] - Earnings recorded before (default: now).
  @GET('/api/v1/admin/finance/payouts')
  Future<GetApiV1AdminFinancePayoutsResponse> payouts({
    @Query('from') String? from,
    @Query('to') String? to,
  });

  @GET('/api/v1/admin/finance/failed-payments')
  Future<GetApiV1AdminFinanceFailedPaymentsResponse> failed({
    @Query('kind') Kind3? kind,
    @Query('purpose') Purpose? purpose,
    @Query('page') num? page = 1,
    @Query('limit') num? limit = 20,
  });

  /// [from] - Earnings recorded on or after (default: 30 days ago).
  ///
  /// [to] - Earnings recorded before (default: now).
  @GET('/api/v1/admin/finance/payouts.csv')
  Future<String> payoutsCsv({
    @Query('from') String? from,
    @Query('to') String? to,
  });

  /// [from] - Recorded on or after (default: 30 days ago).
  ///
  /// [to] - Recorded before (default: now). At most 366 days from `from`.
  @GET('/api/v1/admin/finance/ledger.csv')
  Future<String> ledgerCsv({
    @Query('from') String? from,
    @Query('to') String? to,
  });

  /// [from] - Recorded on or after (default: 30 days ago).
  ///
  /// [to] - Recorded before (default: now). At most 366 days from `from`.
  @GET('/api/v1/admin/finance/payments.csv')
  Future<String> paymentsCsv({
    @Query('from') String? from,
    @Query('to') String? to,
  });

  @POST('/api/v1/admin/finance/reconciliation')
  Future<PostApiV1AdminFinanceReconciliationResponse> reconcile({
    @Body() required ReconcileRequestDto body,
  });
}
