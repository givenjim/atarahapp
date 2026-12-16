// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/get_api_v1_admin_ai_settings_response.dart';
import '../models/get_api_v1_admin_ai_usage_response.dart';
import '../models/patch_api_v1_admin_ai_flags_key_response.dart';
import '../models/put_api_v1_admin_ai_limits_response.dart';
import '../models/set_ai_flag_dto.dart';
import '../models/set_ai_limits_dto.dart';

part 'admin_ai_client.g.dart';

@RestApi()
abstract class AdminAiClient {
  factory AdminAiClient(Dio dio, {String? baseUrl}) = _AdminAiClient;

  @GET('/api/v1/admin/ai/settings')
  Future<GetApiV1AdminAiSettingsResponse> settings();

  @PATCH('/api/v1/admin/ai/flags/{key}')
  Future<PatchApiV1AdminAiFlagsKeyResponse> setFlag({
    @Path('key') required String key,
    @Body() required SetAiFlagDto body,
  });

  @PUT('/api/v1/admin/ai/limits')
  Future<PutApiV1AdminAiLimitsResponse> setLimits({
    @Body() required SetAiLimitsDto body,
  });

  /// [from] - On or after (default: 30 days ago).
  ///
  /// [to] - Before (default: now). At most 366 days from `from`.
  @GET('/api/v1/admin/ai/usage')
  Future<GetApiV1AdminAiUsageResponse> usage({
    @Query('from') String? from,
    @Query('to') String? to,
  });
}
