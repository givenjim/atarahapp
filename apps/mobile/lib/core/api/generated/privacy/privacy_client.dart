// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/accept_consent_dto.dart';
import '../models/get_api_v1_me_consents_response.dart';
import '../models/post_api_v1_me_consents_response.dart';

part 'privacy_client.g.dart';

@RestApi()
abstract class PrivacyClient {
  factory PrivacyClient(Dio dio, {String? baseUrl}) = _PrivacyClient;

  @GET('/api/v1/me/consents')
  Future<GetApiV1MeConsentsResponse> overview();

  @POST('/api/v1/me/consents')
  Future<PostApiV1MeConsentsResponse> accept({
    @Body() required AcceptConsentDto body,
  });
}
